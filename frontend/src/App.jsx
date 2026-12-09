import { useEffect, useMemo, useState } from 'react'
import { MapContainer, GeoJSON } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'
import { loadUserProgress, saveQuizAttempt } from './api'
import ProfileMenu from './ProfileMenu.jsx';
import { Link } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { submitAttempt } from "./api/progress";

const continents = [
  'North America',
  'South America',
  'Europe',
  'Africa',
  'Asia',
  'Oceania',
]

const getHeatmapColor = (interval) => {
  if (!interval || interval <= 0) return '#cbd5e1'
  if (interval <= 1) return '#dc4c3e'
  if (interval <= 2) return '#e66d37'
  if (interval <= 4) return '#ee9235'
  if (interval <= 6) return '#e7b43b'
  if (interval <= 10) return '#c5c946'
  if (interval <= 16) return '#94c454'
  if (interval <= 25) return '#5cb868'
  if (interval <= 40) return '#34a382'
  return '#1e848d'
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

// Determines which continent a location belongs to.
function getFeatureContinent(feature) {
  const countryName = feature.properties.ADMIN

  if (
    countryName === 'Martinique' ||
    countryName === 'Guadeloupe' ||
    countryName === 'Saba' ||
    countryName === 'Sint Eustatius'
  ) {
    return 'North America'
  }

  if (countryName === 'French Guiana') {
    return 'South America'
  }

  return feature.properties.CONTINENT
}

const REGION_CODE_FALLBACKS = {
  France: 'FRA',
  Norway: 'NOR',
  Kosovo: 'XKX',
}

function getQuizRegionCode(feature) {
  if (!feature || !feature.properties) return ''
  const adminName = String(feature.properties.ADMIN ?? '').trim()
  if (REGION_CODE_FALLBACKS[adminName]) {
    return REGION_CODE_FALLBACKS[adminName]
  }

  const a3 = String(feature.properties.ISO_A3 ?? '').trim().toUpperCase()
  if (a3 && a3 !== '-99') return a3

  const a2 = String(feature.properties.ISO_A2 ?? '').trim().toUpperCase()
  if (a2 && a2 !== '-99') return a2

  return ''
}

// Checks whether a studied country feature is currently due for review.
function isCountryFeatureDue(feature, userProgressMap, now = Date.now()) {
  const code = getQuizRegionCode(feature)
  if (!code) return false

  const record = userProgressMap[code]
  if (!record || Number(record.interval) <= 0 || !record.next_review) {
    return false
  }

  const dueTime = new Date(record.next_review).getTime()
  return !Number.isNaN(dueTime) && dueTime <= now
}

// Determines whether a location is part of the quiz.
function isQuizLocation(feature) {
  if (!feature || !feature.properties) return false
  if (feature.properties.IS_QUIZ_LOCATION === false) return false

  const adminName = String(feature.properties.ADMIN ?? '').trim()
  if (!adminName) return false

  if (mapOnlyLocations.includes(adminName)) {
    return false
  }

  return true
}

// Locations that remain on the map but are excluded from quizzes.
const mapOnlyLocations = [
  'Hong Kong S.A.R.',
  'Hong Kong SAR',
  'Macao SAR',
  'Macao S.A.R',
  'Siachen Glacier',
]

// Marks the locations above as map-only.
function markMapOnlyLocations(data) {
  return {
    ...data,
    features: data.features.map((feature) =>
      mapOnlyLocations.includes(feature.properties.ADMIN)
        ? {
            ...feature,
            properties: {
              ...feature.properties,
              IS_QUIZ_LOCATION: false,
            },
          }
        : feature
    ),
  }
}

function getRandomCountry(countryList) {
  const randomIndex = Math.floor(Math.random() * countryList.length)
  return countryList[randomIndex]
}

function WorldMap({
  countries,
  currentCountry,
  correctCountries = [],
  incorrectCountry,
  skippedCountry,
  selectedContinent,
  interactive,
  awaitingAcknowledgment,
  onCountryClick,
  onInspectCountry,
  userProgressMap = {},
}) {
  const isUnfilteredQuizMode =
    selectedContinent === 'Global' || selectedContinent === 'Due'

  const getCountryStyle = (feature) => {
    if (!feature || !feature.properties) {
      return { color: '#333', weight: 1, fillColor: '#9ca3af', fillOpacity: 0.8 }
    }

    const countryName = feature.properties.ADMIN
    const featureContinent = getFeatureContinent(feature)

    const code = getQuizRegionCode(feature)
    const masteryRecord = code ? userProgressMap[code] || null : null

    const interval = masteryRecord ? masteryRecord.interval : 0

    // Global and Due quizzes keep every continent normally colored.
    if (
      interactive &&
      !isUnfilteredQuizMode &&
      featureContinent !== selectedContinent
    ) {
      return {
        color: '#475569',
        weight: 1,
        fillColor: '#64748b',
        fillOpacity: 0.8,
      }
    }

    // 1. Correctly identified countries in current session turn bright green
    if (correctCountries.includes(countryName)) {
      return {
        color: '#166534',
        weight: 2,
        fillColor: '#22c55e',
        fillOpacity: 0.9,
      }
    }

    // 2. Skipped countries turn temporary orange
    if (skippedCountry === countryName) {
      return {
        color: '#c2410c',
        weight: 2,
        fillColor: '#f97316',
        fillOpacity: 0.9,
      }
    }

    // 3. Incorrect guesses turn red
    if (incorrectCountry === countryName) {
      return {
        color: '#991b1b',
        weight: 2,
        fillColor: '#ef4444',
        fillOpacity: 0.9,
      }
    }

    // 4. PostgreSQL SM-2 heatmap for previously studied regions
    if (!interactive && interval && interval > 0) {
      return {
        color: '#334155',
        weight: 0.8,
        fillColor: getHeatmapColor(interval),
        fillOpacity: 0.78,
      }
    }

    // 5. Default unstudied countries stay grey
    return {
      color: '#333',
      weight: 1,
      fillColor: '#9ca3af',
      fillOpacity: 0.8,
    }
  }

  return (
    <MapContainer
      key={interactive ? 'quiz-map' : 'home-map'}
      center={[20, 0]}
      zoom={1.5}
      minZoom={1.5}
      maxZoom={12}
      maxBounds={[
        [-90, -180],
        [85, 200],
      ]}
      maxBoundsViscosity={1.0}
      worldCopyJump={false}
      style={{ height: '500px', width: '100%' }}
    >
      {countries && (
        <GeoJSON
          key={`${selectedContinent}-${currentCountry}-${correctCountries.length}-${incorrectCountry}-${skippedCountry}-${Object.values(userProgressMap)
            .map((r) => `${r.region_code ?? ''}:${r.interval ?? 0}:${r.next_review ?? ''}`)
            .join('|')}`}
          data={countries}
          style={getCountryStyle}
          onEachFeature={(feature, layer) => {
            const countryName = feature.properties.ADMIN
            const featureContinent = getFeatureContinent(feature)
            const quizLocation = isQuizLocation(feature)

            layer.on({
              mouseover: () => {
                const originalStyle = getCountryStyle(feature)
                layer.setStyle({
                  ...originalStyle,
                  color: '#111827',
                  weight: (originalStyle.weight || 1) + 1,
                  fillOpacity: Math.min((originalStyle.fillOpacity || 0.8) + 0.15, 1),
                })
              },
              mouseout: () => {
                layer.setStyle(getCountryStyle(feature))
              },
            })

            if (
              interactive &&
              !awaitingAcknowledgment &&
              (isUnfilteredQuizMode || featureContinent === selectedContinent) &&
              (!quizLocation || !correctCountries.includes(countryName))
            ) {
              layer.on({
                click: () => {
                  onCountryClick(countryName, quizLocation)
                },
              })
            } else if (!interactive && typeof onInspectCountry === 'function') {
              layer.on({
                click: () => {
                  const code = getQuizRegionCode(feature)
                  const masteryRecord = code ? userProgressMap[code] || null : null
                  const interval = masteryRecord ? Number(masteryRecord.interval) || 0 : 0
                  onInspectCountry({
                    name: countryName,
                    interval,
                    isQuizLocation: quizLocation,
                  })
                },
              })
            }
          }}
        />
      )}
    </MapContainer>
  )
}

function App() {
  const { user, loading, hasSession } = useAuth();

  const [countries, setCountries] = useState(null)
  const [currentPage, setCurrentPage] = useState('home')
  const [selectedContinent, setSelectedContinent] = useState('')

  const [currentCountry, setCurrentCountry] = useState(null)
  const [remainingCountries, setRemainingCountries] = useState([])
  const [correctCountries, setCorrectCountries] = useState([])

  // Tracks learned countries across quizzes during this application session.
  const [learnedCountries, setLearnedCountries] = useState([])

  // State to hold PostgreSQL SM-2 progress records indexed by region code
  const [userProgressMap, setUserProgressMap] = useState({})

  const [incorrectCountry, setIncorrectCountry] = useState(null)
  const [skippedCountry, setSkippedCountry] = useState(null)
  const [awaitingAcknowledgment, setAwaitingAcknowledgment] = useState(false)

  const [score, setScore] = useState(0)
  const [maxScore, setMaxScore] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [quizFinished, setQuizFinished] = useState(false)

  const [feedback, setFeedback] = useState('')
  const [quizStarted, setQuizStarted] = useState(false)

  const [countryMistakes, setCountryMistakes] = useState({})
  const [pendingSave, setPendingSave] = useState(Promise.resolve())

  const [clickedCountryInfo, setClickedCountryInfo] = useState(null)

const fetchUserProgress = async () => {
    if (loading || !hasSession) {
        return;
    }

    try {
        const res = await loadUserProgress();

        if (!res) {
            return;
        }

        const rawData = res?.data || res;

        const records =
            rawData?.masteryRecords ||
            (Array.isArray(rawData)
                ? rawData
                : Object.values(rawData || {}));

        const map = {};

        records.forEach((item) => {
            const code = String(item.region_code ?? "")
                .trim()
                .toUpperCase();

            if (code) map[code] = item;
        });

        setUserProgressMap(map);

    } catch (err) {
        console.error("Error loading progress:", err);
    }
};

  const recordQuizAttempt = (regionCode, quality) => {
    const savePromise = Promise.resolve(saveQuizAttempt(1, regionCode, quality))
      .then(() => fetchUserProgress())
      .catch((err) => console.error('Error saving attempt:', err))

    setPendingSave(savePromise)
    return savePromise
  }

  // Fetch user progress from backend safely on load
useEffect(() => {
    setUserProgressMap({});

    if (!loading && hasSession) {
        fetchUserProgress();
    }
}, [loading, hasSession, user?.id]);

  // Run quiz timer while a quiz is active
  useEffect(() => {
    if (currentPage !== 'quiz' || !quizStarted || quizFinished) return

    const timerId = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(timerId)
  }, [currentPage, quizStarted, quizFinished])

  // Separates French territories and combines Guadeloupe's islands.
  const splitFrance = (data) => {
    const newFeatures = []
    const guadeloupePolygons = []

    data.features.forEach((feature) => {
      if (feature.properties.ADMIN === 'France') {
        feature.geometry.coordinates.forEach((polygon, index) => {
          let pieceName = 'France'

          if (index === 5) {
            pieceName = 'Martinique'
          } else if ([6, 7, 8].includes(index)) {
            guadeloupePolygons.push(polygon)
            return
          } else if (index === 9) {
            pieceName = 'French Guiana'
          }

          newFeatures.push({
            ...feature,
            properties: {
              ...feature.properties,
              ADMIN: pieceName,
            },
            geometry: {
              type: 'MultiPolygon',
              coordinates: [polygon],
            },
          })
        })

        // All three Guadeloupe islands become one quiz feature.
        newFeatures.push({
          ...feature,
          properties: {
            ...feature.properties,
            ADMIN: 'Guadeloupe',
          },
          geometry: {
            type: 'MultiPolygon',
            coordinates: guadeloupePolygons,
          },
        })
      } else {
        newFeatures.push(feature)
      }
    })

    return {
      ...data,
      features: newFeatures,
    }
  }

  // Separates Saba and Sint Eustatius from the Netherlands.
  const splitNetherlands = (data) => {
    const newFeatures = []

    data.features.forEach((feature) => {
      if (feature.properties.ADMIN === 'Netherlands') {
        const remainingPolygons = []

        feature.geometry.coordinates.forEach((polygon, index) => {
          let pieceName = null

          if (index === 10) {
            pieceName = 'Sint Eustatius'
          } else if (index === 11) {
            pieceName = 'Saba'
          }

          if (pieceName) {
            newFeatures.push({
              ...feature,
              properties: {
                ...feature.properties,
                ADMIN: pieceName,
                IS_QUIZ_LOCATION: false,
              },
              geometry: {
                type: 'MultiPolygon',
                coordinates: [polygon],
              },
            })
          } else {
            remainingPolygons.push(polygon)
          }
        })

        // Keep the rest of the Netherlands together in Europe.
        newFeatures.push({
          ...feature,
          geometry: {
            type: 'MultiPolygon',
            coordinates: remainingPolygons,
          },
        })
      } else {
        newFeatures.push(feature)
      }
    })

    return {
      ...data,
      features: newFeatures,
    }
  }

  useEffect(() => {
    fetch('/data/countries.geojson')
      .then((response) => response.json())
      .then((data) => {
        const franceUpdated = splitFrance(data)
        const finalData = splitNetherlands(franceUpdated)
        const mapOnlyUpdated = markMapOnlyLocations(finalData)
        setCountries(mapOnlyUpdated)
      })
  }, [])

  // Helper to count quiz questions for the selected mode before starting
  const getQuizPoolForMode = (mode) => {
    if (!countries) return []
    const now = Date.now()
    return countries.features.filter((feature) => {
      if (!isQuizLocation(feature)) return false
      if (mode === 'Due') {
        return isCountryFeatureDue(feature, userProgressMap, now)
      }
      return mode === 'Global' || getFeatureContinent(feature) === mode
    })
  }

  // Opens the selected continent or quiz mode screen.
  const openQuiz = (continent) => {
    const initialPool = getQuizPoolForMode(continent)
    setSelectedContinent(continent)
    setCurrentCountry(null)
    setRemainingCountries([])
    setCorrectCountries([])
    setIncorrectCountry(null)
    setSkippedCountry(null)
    setAwaitingAcknowledgment(false)
    setFeedback('')
    setScore(0)
    setMaxScore(initialPool.length)
    setElapsedSeconds(0)
    setQuizFinished(false)
    setQuizStarted(false)
    setCountryMistakes({})
    setClickedCountryInfo(null)
    setCurrentPage('quiz')
  }

  // Returns the player to the homepage.
  const returnHome = async () => {
    await pendingSave
    await fetchUserProgress()
    setCurrentPage('home')
    setCurrentCountry(null)
    setRemainingCountries([])
    setIncorrectCountry(null)
    setSkippedCountry(null)
    setAwaitingAcknowledgment(false)
    setFeedback('')
    setScore(0)
    setMaxScore(0)
    setElapsedSeconds(0)
    setQuizFinished(false)
    setQuizStarted(false)
    setCountryMistakes({})
    setClickedCountryInfo(null)
  }

  // Starts a fresh quiz.
  const startQuiz = () => {
    if (!countries) return

    const continentCountries = getQuizPoolForMode(selectedContinent)

    if (continentCountries.length === 0) {
      setFeedback(
        selectedContinent === 'Due'
          ? 'No countries are due for review right now.'
          : `No locations were found for ${selectedContinent}.`
      )
      return
    }

    setRemainingCountries(continentCountries)
    setCorrectCountries([])
    setIncorrectCountry(null)
    setSkippedCountry(null)
    setAwaitingAcknowledgment(false)
    setScore(0)
    setMaxScore(continentCountries.length)
    setElapsedSeconds(0)
    setQuizFinished(false)
    setFeedback('')
    setQuizStarted(true)
    setCountryMistakes({})

    const randomCountry = getRandomCountry(continentCountries)
    setCurrentCountry(randomCountry.properties.ADMIN)
  }

  // Checks the player's map selection.
  const checkAnswer = (countryName) => {
    if (!currentCountry || awaitingAcknowledgment) return

    if (countryName === currentCountry) {
      const updatedCorrectCountries = [
        ...correctCountries,
        countryName,
      ]

      setCorrectCountries(updatedCorrectCountries)

      // Save the country as learned for the homepage map.
      setLearnedCountries((previousCountries) => {
        if (previousCountries.includes(countryName)) {
          return previousCountries
        }

        return [...previousCountries, countryName]
      })

      setIncorrectCountry(null)
      setScore((previousScore) => previousScore + 1)

      const countryFeature = countries.features.find(
        (f) => f.properties.ADMIN === countryName
      )
      if (countryFeature) {
        const regionCode = getQuizRegionCode(countryFeature)
        if (regionCode) {
          const mistakes = countryMistakes[countryName] || 0
          let quality = 5
          if (mistakes === 1) quality = 4
          else if (mistakes === 2) quality = 3
          else if (mistakes >= 3) quality = 2

          recordQuizAttempt(regionCode, quality)
        }
      }

      // Remove the correctly identified country from the question pool.
      const updatedRemainingCountries = remainingCountries.filter(
        (feature) => feature.properties.ADMIN !== currentCountry
      )

      setRemainingCountries(updatedRemainingCountries)

      // Check whether every country has been identified.
      if (updatedRemainingCountries.length === 0) {
        setCurrentCountry(null)
        setQuizFinished(true)
        setFeedback('Quiz complete! You finished every location.')
        setCountryMistakes({})
        return
      }

      // Automatically select another random country.
      const nextCountry = getRandomCountry(updatedRemainingCountries)
      setCurrentCountry(nextCountry.properties.ADMIN)
      setFeedback('')
    } else {
      const mistakesSoFar = (countryMistakes[currentCountry] || 0) + 1

      if (mistakesSoFar >= 4) {
        // 4 attempts exhausted — trigger acknowledgment state (same as skip)
        setSkippedCountry(currentCountry)
        setIncorrectCountry(null)
        setAwaitingAcknowledgment(true)
        setFeedback(`Out of attempts! This is ${currentCountry}. Take a moment to study its location.`)

        // Save quality 1 to database for failing
        const countryFeature = countries.features.find(
          (f) => f.properties.ADMIN === currentCountry
        )
        if (countryFeature) {
          const regionCode = getQuizRegionCode(countryFeature)
          if (regionCode) {
            recordQuizAttempt(regionCode, 1)
          }
        }

        // Clear mistake tracking for this country
        setCountryMistakes((prev) => {
          const copy = { ...prev }
          delete copy[currentCountry]
          return copy
        })
      } else {
        // Still have attempts left (1, 2, or 3)
        setIncorrectCountry(countryName)
        setFeedback(`That's ${countryName} (Attempt ${mistakesSoFar}/4). Try again!`)

        setCountryMistakes((prev) => ({
          ...prev,
          [currentCountry]: mistakesSoFar,
        }))
      }
    }
  }

  // Handles both quiz countries and read-only locations.
  const handleMapClick = (countryName, quizLocation) => {
    if (!quizLocation) {
      setFeedback(
        `${countryName} is a map location, not a quiz question.`
      )
      return
    }

    checkAnswer(countryName)
  }

  // Skips the current question and reveals its correct location.
  const skipQuestion = () => {
    if (!currentCountry || awaitingAcknowledgment) return

    setSkippedCountry(currentCountry)
    setIncorrectCountry(null)
    setAwaitingAcknowledgment(true)
    setFeedback(`This is ${currentCountry}. Take a moment to study its location.`)

    const countryFeature = countries.features.find(
      (f) => f.properties.ADMIN === currentCountry
    )
    if (countryFeature) {
      const regionCode = getQuizRegionCode(countryFeature)
      if (regionCode) {
        recordQuizAttempt(regionCode, 1)
      }
    }

    setCountryMistakes((prev) => ({
      ...prev,
      [currentCountry]: (prev[currentCountry] || 0) + 3,
    }))
  }

  // Acknowledges the skipped country and moves to another question.
  const continueQuiz = () => {
    if (!awaitingAcknowledgment) return

    // Permanently remove the skipped/failed country from the remaining pool
    const updatedRemaining = remainingCountries.filter(
      (feature) => feature.properties.ADMIN !== skippedCountry
    )
    setRemainingCountries(updatedRemaining)

    // Check if that was the last country in the quiz
    if (updatedRemaining.length === 0) {
      setCurrentCountry(null)
      setSkippedCountry(null)
      setAwaitingAcknowledgment(false)
      setQuizFinished(true)
      setFeedback('Quiz complete! You finished every location.')
      return
    }

    const nextCountry = getRandomCountry(updatedRemaining)

    setCurrentCountry(nextCountry.properties.ADMIN)
    setSkippedCountry(null)
    setIncorrectCountry(null)
    setAwaitingAcknowledgment(false)
    setFeedback('')
  }

  const masterySummary = useMemo(() => {
    const records = Object.values(userProgressMap).filter(Boolean)
    const studied = records.filter((r) => Number(r.interval) > 0)
    const now = Date.now()

    const dueCount = studied.filter((r) => {
      if (!r.next_review) return false
      const dueTime = new Date(r.next_review).getTime()
      return !Number.isNaN(dueTime) && dueTime <= now
    }).length

    const avgInterval =
      studied.length > 0
        ? (
            studied.reduce((sum, r) => sum + Number(r.interval), 0) /
            studied.length
          ).toFixed(1)
        : '0.0'

    return { studiedCount: studied.length, dueCount, avgInterval }
  }, [userProgressMap])

  const scorePercentage =
    maxScore > 0 ? Math.round((score / maxScore) * 100) : 0

  return (
    <div className="app">
      <header>
        <div className="header-title">
          <h1>
            <Link to="/" className="title-link">GeoFill</Link>
          </h1>
          <p>Fill the Map. Learn the World.</p>
        </div>
        
        <ProfileMenu />
      </header>

      <main>
        {currentPage === 'home' ? (
          <>
            <div className="game-info">
              <h2>World Map</h2>
              <p>
                Choose a continent below to start practicing.
              </p>
            </div>

            <div className="map-container">
              {countries && (
                <WorldMap
                  countries={countries}
                  currentCountry={null}
                  correctCountries={[]}
                  incorrectCountry={null}
                  skippedCountry={null}
                  selectedContinent=""
                  interactive={false}
                  awaitingAcknowledgment={false}
                  onInspectCountry={setClickedCountryInfo}
                  userProgressMap={userProgressMap}
                />
              )}
            </div>

            <div
              style={{
                textAlign: 'center',
                minHeight: '24px',
                marginTop: '10px',
                fontSize: '0.9rem',
              }}
            >
              {clickedCountryInfo ? (
                <span>
                  <strong>{clickedCountryInfo.name}</strong> —{' '}
                  {!clickedCountryInfo.isQuizLocation
                    ? 'Map-only location'
                    : clickedCountryInfo.interval > 0
                    ? `Interval: ${clickedCountryInfo.interval} ${
                        clickedCountryInfo.interval === 1 ? 'day' : 'days'
                      }`
                    : 'Unstudied'}
                </span>
              ) : (
                <span>Click a country to see its interval</span>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '24px',
                margin: '16px 0 8px',
                fontSize: '0.95rem',
              }}
            >
              <div>Studied: <strong>{masterySummary.studiedCount}</strong></div>
              <div>Due for Review: <strong>{masterySummary.dueCount}</strong></div>
              <div>Avg Interval: <strong>{masterySummary.avgInterval} days</strong></div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '12px',
                margin: '12px 0 20px',
                fontSize: '0.85rem',
              }}
            >
              {[
                { label: 'Unstudied', color: '#cbd5e1' },
                { label: 'Due (<= 1d)', color: '#dc4c3e' },
                { label: '2d', color: '#e66d37' },
                { label: '4d', color: '#ee9235' },
                { label: '6d', color: '#e7b43b' },
                { label: '10d', color: '#c5c946' },
                { label: '16d', color: '#94c454' },
                { label: '25d', color: '#5cb868' },
                { label: '40d+', color: '#1e848d' },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <span
                    style={{
                      width: '14px',
                      height: '14px',
                      borderRadius: '3px',
                      backgroundColor: item.color,
                      border: '1px solid rgba(0,0,0,0.2)',
                      display: 'inline-block',
                    }}
                  />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>

            <div className="continent-selection">
              <h2>Choose a Continent</h2>

              <div className="continent-buttons">
                {continents.map((continent) => (
                  <button
                    key={continent}
                    onClick={() => openQuiz(continent)}
                  >
                    {continent}
                  </button>
                ))}

                <button onClick={() => openQuiz('Global')}>
                  Global Quiz
                </button>

                <button
                  onClick={() => openQuiz('Due')}
                  disabled={masterySummary.dueCount === 0}
                >
                  Due Countries ({masterySummary.dueCount})
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="game-info">
              <h2>
                {selectedContinent === 'Due'
                  ? 'Due Countries Quiz'
                  : `${selectedContinent} Quiz`}
              </h2>
              <p>
                {selectedContinent === 'Due'
                  ? 'Practice only the countries currently due for review.'
                  : selectedContinent === 'Global'
                  ? 'Identify locations around the world.'
                  : `Identify the locations in ${selectedContinent}.`}
              </p>

              <div
                className="score"
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '24px',
                }}
              >
                <span>
                  Score: {score} / {maxScore}
                </span>
                <span>
                  Time: {formatDuration(elapsedSeconds)}
                </span>
              </div>
            </div>

            <div className="map-container">
              {countries && (
                <WorldMap
                  countries={countries}
                  currentCountry={currentCountry}
                  correctCountries={correctCountries}
                  incorrectCountry={incorrectCountry}
                  skippedCountry={skippedCountry}
                  selectedContinent={selectedContinent}
                  interactive={true}
                  awaitingAcknowledgment={awaitingAcknowledgment}
                  onCountryClick={handleMapClick}
                  userProgressMap={userProgressMap}
                />
              )}
            </div>

            <div className="question">
              {!quizStarted ? (
                <h2>Ready to play?</h2>
              ) : awaitingAcknowledgment ? (
                <h2>Skipped: {skippedCountry}</h2>
              ) : currentCountry ? (
                <h2>Find: {currentCountry}</h2>
              ) : (
                <h2>Quiz Complete!</h2>
              )}

              {feedback && (
                <p className="feedback">
                  {feedback}
                </p>
              )}

              {quizFinished && (
                <div
                  className="quiz-summary"
                  style={{
                    margin: '12px auto',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    backgroundColor: '#f1f5f9',
                    maxWidth: '340px',
                    fontSize: '1rem',
                  }}
                >
                  <p style={{ margin: '4px 0' }}>
                    Final Score: <strong>{score} / {maxScore}</strong> ({scorePercentage}%)
                  </p>
                  <p style={{ margin: '4px 0' }}>
                    Total Time: <strong>{formatDuration(elapsedSeconds)}</strong>
                  </p>
                </div>
              )}

              <div className="quiz-buttons">
                {!quizStarted && (
                  <button onClick={startQuiz}>
                    Start Quiz
                  </button>
                )}

                {quizFinished && (
                  <button onClick={startQuiz}>
                    Play Again
                  </button>
                )}

                {quizStarted && currentCountry && !awaitingAcknowledgment && (
                  <button
                    className="home-button"
                    onClick={skipQuestion}
                  >
                    Skip Question
                  </button>
                )}

                {awaitingAcknowledgment && (
                  <button onClick={continueQuiz}>
                    Continue Quiz
                  </button>
                )}

                <button
                  className="home-button"
                  onClick={returnHome}
                >
                  Quit to Homepage
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App