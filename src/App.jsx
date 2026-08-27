import { useState } from 'react'
import JSZip from 'jszip'


function StepCard({ number, title, image, desc }) {
  return (
    <div
      style={{
        background: '#15151d',
        border: '1px solid #23232d',
        borderRadius: '24px',
        padding: '20px',
        marginBottom: '16px'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '12px'
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: '#5b5cff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '700'
          }}
        >
          {number}
        </div>

        <div style={{ fontWeight: '700' }}>
          {title}
        </div>
      </div>

      <img
        src={image}
        alt={title}
        style={{
          width: '100%',
          borderRadius: '18px',
          border: '1px solid #23232d'
        }}
      />

      <p
        style={{
          color: '#a1a1aa',
          marginTop: '12px',
          lineHeight: 1.5
        }}
      >
        {desc}
      </p>
    </div>
  )
}


function What({ next }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b0b0f',
        color: 'white',
        padding: '24px',
        maxWidth: '430px',
        margin: '0 auto',
        fontFamily: 'sans-serif'
      }}
    >
      <h1
        style={{
          fontSize: '32px',
          fontWeight: '800',
          textAlign: 'center',
          marginBottom: '12px'
        }}
      >
        WHAT
      </h1>

      <p
        style={{
          color: '#9ca3af',
          textAlign: 'center',
          lineHeight: 1.6,
          marginBottom: '24px'
        }}
      >
        FollowWatch는 인스타그램의 팔로워 · 팔로잉 변화를
        안전하게 분석하는 앱입니다.
      </p>

      <button
        onClick={next}
        style={{
          width: '100%',
          padding: '16px',
          border: 'none',
          borderRadius: '16px',
          background: '#5b5cff',
          color: 'white',
          fontSize: '16px',
          fontWeight: '700',
          cursor: 'pointer'
        }}
      >
        HOW 보기
      </button>
    </div>
  )
}


function TutorialPage({ title, steps, next }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b0b0f',
        color: 'white',
        padding: '24px',
        maxWidth: '430px',
        margin: '0 auto',
        fontFamily: 'sans-serif'
      }}
    >
      <h1
        style={{
          fontSize: '32px',
          fontWeight: '800',
          textAlign: 'center',
          marginBottom: '12px'
        }}
      >
        HOW
      </h1>

      <p
        style={{
          color: '#9ca3af',
          textAlign: 'center',
          marginBottom: '24px'
        }}
      >
        {title}
      </p>

      {steps.map((step) => (
        <StepCard
          key={step.number}
          {...step}
        />
      ))}

      <button
        onClick={next}
        style={{
          width: '100%',
          padding: '16px',
          border: 'none',
          borderRadius: '16px',
          background: '#5b5cff',
          color: 'white',
          fontSize: '16px',
          fontWeight: '700',
          cursor: 'pointer'
        }}
      >
        다음
      </button>
    </div>
  )
}


/*
========================================================
팔로워 데이터 추출
========================================================
*/

function extractFollowerUsernames(data) {
  const usernames = []

  if (!Array.isArray(data)) {
    return usernames
  }

  data.forEach((item) => {
    if (!item || typeof item !== 'object') {
      return
    }

    if (!Array.isArray(item.string_list_data)) {
      return
    }

    item.string_list_data.forEach((entry) => {
      if (
        entry &&
        typeof entry.value === 'string' &&
        entry.value.trim() !== ''
      ) {
        usernames.push(entry.value.trim())
      }
    })
  })

  return [...new Set(usernames)]
}


/*
========================================================
팔로잉 데이터 분석
========================================================

Instagram following.json 구조:

{
  "relationships_following": [
    {
      "title": "username",
      "string_list_data": [
        {
          "href": "...",
          "timestamp": 123
        }
      ]
    }
  ]
}

*/

function analyzeFollowingData(data) {
  const validUsernames = []
  const suspicious = []

  if (
    !data ||
    !Array.isArray(data.relationships_following)
  ) {
    return {
      usernames: [],
      suspicious: []
    }
  }

  data.relationships_following.forEach((item, index) => {
    const username =
      typeof item?.title === 'string'
        ? item.title.trim()
        : ''

    const listData = Array.isArray(
      item?.string_list_data
    )
      ? item.string_list_data
      : []

    const firstEntry = listData[0]

    const href =
      typeof firstEntry?.href === 'string'
        ? firstEntry.href
        : ''

    const timestamp =
      firstEntry?.timestamp

    /*
    ================================================
    정상적인 데이터인지 확인
    ================================================
    */

    const reasons = []

    // username이 없는 경우
    if (!username) {
      reasons.push('사용자 이름 없음')
    }

    // string_list_data가 없는 경우
    if (listData.length === 0) {
      reasons.push('팔로잉 상세 데이터 없음')
    }

    // href가 없는 경우
    if (!href) {
      reasons.push('프로필 주소 없음')
    }

    // Instagram URL인지 확인
    if (
      href &&
      !href.includes('instagram.com')
    ) {
      reasons.push('Instagram 주소 형식 이상')
    }

    // timestamp가 없는 경우
    if (
      timestamp === undefined ||
      timestamp === null
    ) {
      reasons.push('시간 정보 없음')
    }

    /*
    ================================================
    username 형식 검사
    ================================================
    */

    if (username) {
      const usernamePattern =
        /^[a-zA-Z0-9._]+$/

      if (!usernamePattern.test(username)) {
        reasons.push('사용자 이름 형식 확인 필요')
      }
    }

    /*
    ================================================
    정상 / 의심 분리
    ================================================
    */

    if (reasons.length > 0) {
      suspicious.push({
        index: index + 1,
        username: username || '(이름 없음)',
        href,
        reasons
      })
    }

    if (username) {
      validUsernames.push(username)
    }
  })

  return {
    usernames: [...new Set(validUsernames)],
    suspicious
  }
}


/*
========================================================
UPLOAD
========================================================
*/

function Upload() {
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [selectedFile, setSelectedFile] =
    useState(null)

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')


  /*
  ======================================================
  ZIP 파일 선택
  ======================================================
  */

  const handleFile = async (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    setSelectedFile(file)
    setFileName(file.name)

    const sizeMB = (
      file.size /
      (1024 * 1024)
    ).toFixed(2)

    setFileSize(`${sizeMB} MB`)

    setError('')
    setResult(null)

    try {
      const zip =
        await JSZip.loadAsync(file)

      console.log(
        '===== ZIP 내부 파일 ====='
      )

      Object.keys(zip.files).forEach(
        (name) => {
          console.log(name)
        }
      )

      console.log(
        '========================'
      )
    } catch (err) {
      console.error(
        'ZIP 읽기 실패:',
        err
      )

      setError(
        'ZIP 파일을 읽을 수 없습니다.'
      )

      setSelectedFile(null)
      setFileName('')
      setFileSize('')
    }
  }


  /*
  ======================================================
  분석
  ======================================================
  */

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError(
        '먼저 ZIP 파일을 선택해주세요.'
      )
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const zip =
        await JSZip.loadAsync(
          selectedFile
        )

      let followers = []
      let following = []

      let followingSuspicious = []

      const fileNames =
        Object.keys(zip.files)

      console.log(
        '===== ZIP 파일 목록 ====='
      )

      console.log(fileNames)


      /*
      ================================================
      ZIP 내부 JSON 탐색
      ================================================
      */

      for (const filePath of fileNames) {
        const file =
          zip.files[filePath]

        if (file.dir) continue

        const lowerPath =
          filePath.toLowerCase()

        if (
          !lowerPath.endsWith('.json')
        ) {
          continue
        }

        let json

        try {
          const text =
            await file.async('text')

          json = JSON.parse(text)
        } catch {
          continue
        }

        const currentFileName =
          lowerPath.split('/').pop()

        console.log(
          'JSON 파일:',
          filePath
        )


        /*
        ==============================================
        FOLLOWERS
        ==============================================
        */

        if (
          currentFileName.includes(
            'followers'
          ) &&
          !currentFileName.includes(
            'following'
          )
        ) {
          const usernames =
            extractFollowerUsernames(
              json
            )

          console.log(
            '팔로워 사용자 수:',
            usernames.length
          )

          followers.push(
            ...usernames
          )

          continue
        }


        /*
        ==============================================
        FOLLOWING
        ==============================================
        */

        if (
          currentFileName ===
          'following.json'
        ) {
          console.log(
            '===== following.json 발견 ====='
          )

          console.log(
            'relationships_following:',
            json?.relationships_following
              ?.length
          )

          const analysis =
            analyzeFollowingData(
              json
            )

          following.push(
            ...analysis.usernames
          )

          followingSuspicious.push(
            ...analysis.suspicious
          )

          console.log(
            '팔로잉 사용자 수:',
            analysis.usernames.length
          )

          console.log(
            '의심 항목:',
            analysis.suspicious.length
          )

          continue
        }
      }


      /*
      ================================================
      중복 제거
      ================================================
      */

      followers = [
        ...new Set(followers)
      ]

      following = [
        ...new Set(following)
      ]


      /*
      ================================================
      최종 로그
      ================================================
      */

      console.log(
        '===== 최종 결과 ====='
      )

      console.log(
        '팔로워:',
        followers.length
      )

      console.log(
        '팔로잉:',
        following.length
      )

      console.log(
        '의심되는 팔로잉 데이터:',
        followingSuspicious.length
      )


      /*
      ================================================
      데이터 존재 확인
      ================================================
      */

      if (followers.length === 0) {
        throw new Error(
          '팔로워 데이터를 찾지 못했습니다.'
        )
      }

      if (following.length === 0) {
        throw new Error(
          '팔로잉 데이터를 찾지 못했습니다.'
        )
      }


      /*
      ================================================
      맞팔 여부 분석
      ================================================
      */

      const notFollowingBack =
        following.filter(
          (username) =>
            !followers.includes(username)
        )


      const notFollowedByMe =
        followers.filter(
          (username) =>
            !following.includes(username)
        )


      /*
      ================================================
      결과 저장
      ================================================
      */

      setResult({
        followers,
        following,
        notFollowingBack,
        notFollowedByMe,
        followingSuspicious
      })

    } catch (err) {
      console.error(
        '분석 실패:',
        err
      )

      setError(
        err.message ||
        '분석 중 오류가 발생했습니다.'
      )

    } finally {
      setLoading(false)
    }
  }


  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0b0b0f',
        color: 'white',
        padding: '24px',
        maxWidth: '430px',
        margin: '0 auto',
        fontFamily: 'sans-serif'
      }}
    >

      <h1
        style={{
          fontSize: '32px',
          fontWeight: '800',
          textAlign: 'center',
          marginBottom: '12px'
        }}
      >
        UPLOAD
      </h1>


      <p
        style={{
          color: '#9ca3af',
          textAlign: 'center',
          marginBottom: '24px',
          lineHeight: 1.6
        }}
      >
        이메일로 받은 ZIP 파일을 업로드하세요.
      </p>


      <label
        style={{
          display: 'block',
          border: '2px dashed #5b5cff',
          borderRadius: '24px',
          padding: '40px 20px',
          textAlign: 'center',
          cursor: 'pointer'
        }}
      >

        <div
          style={{
            fontSize: '48px',
            marginBottom: '16px'
          }}
        >
          📦
        </div>


        <div
          style={{
            fontWeight: '700',
            marginBottom: '8px',
            fontSize: '18px'
          }}
        >
          {fileName ||
            'ZIP 파일 선택'}
        </div>


        <div
          style={{
            color: '#a1a1aa'
          }}
        >
          Instagram JSON ZIP 파일
        </div>


        {fileName && (
          <div
            style={{
              color: '#5b5cff',
              marginTop: '8px',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            {fileSize}
          </div>
        )}


        <input
          type="file"
          accept=".zip"
          onChange={handleFile}
          style={{
            display: 'none'
          }}
        />

      </label>


      {error && (
        <div
          style={{
            marginTop: '16px',
            padding: '14px',
            borderRadius: '12px',
            background: '#2a1518',
            color: '#ff6b6b',
            fontSize: '14px',
            lineHeight: 1.5
          }}
        >
          {error}
        </div>
      )}


      <button
        onClick={handleAnalyze}
        disabled={
          !selectedFile ||
          loading
        }
        style={{
          width: '100%',
          padding: '16px',
          border: 'none',
          borderRadius: '16px',
          background:
            selectedFile &&
            !loading
              ? '#5b5cff'
              : '#2a2a36',
          color: 'white',
          fontSize: '16px',
          fontWeight: '700',
          marginTop: '24px',
          cursor:
            selectedFile &&
            !loading
              ? 'pointer'
              : 'not-allowed'
        }}
      >
        {loading
          ? '분석 중...'
          : '분석 시작'}
      </button>


      {result && (
        <div
          style={{
            marginTop: '32px'
          }}
        >

          <h2
            style={{
              fontSize: '24px',
              marginBottom: '20px'
            }}
          >
            분석 결과
          </h2>


          {/* =========================================
              숫자 카드
          ========================================= */}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                '1fr 1fr',
              gap: '12px',
              marginBottom: '24px'
            }}
          >

            <div
              style={{
                background: '#15151d',
                border:
                  '1px solid #23232d',
                borderRadius: '18px',
                padding: '18px'
              }}
            >

              <div
                style={{
                  color: '#9ca3af',
                  fontSize: '14px'
                }}
              >
                팔로워
              </div>

              <div
                style={{
                  fontSize: '28px',
                  fontWeight: '800',
                  marginTop: '6px'
                }}
              >
                {result.followers.length}
              </div>

            </div>


            <div
              style={{
                background: '#15151d',
                border:
                  '1px solid #23232d',
                borderRadius: '18px',
                padding: '18px'
              }}
            >

              <div
                style={{
                  color: '#9ca3af',
                  fontSize: '14px'
                }}
              >
                ZIP 팔로잉
              </div>

              <div
                style={{
                  fontSize: '28px',
                  fontWeight: '800',
                  marginTop: '6px'
                }}
              >
                {result.following.length}
              </div>

            </div>

          </div>


          {/* =========================================
              안내
          ========================================= */}

          <div
            style={{
              background: '#18181f',
              border:
                '1px solid #302f3d',
              borderRadius: '18px',
              padding: '18px',
              marginBottom: '16px'
            }}
          >

            <div
              style={{
                fontWeight: '700',
                marginBottom: '8px'
              }}
            >
              ⚠️ ZIP 데이터 확인
            </div>

            <div
              style={{
                color: '#a1a1aa',
                fontSize: '14px',
                lineHeight: 1.6
              }}
            >
              ZIP 파일의 following.json에는{' '}
              <strong
                style={{
                  color: 'white'
                }}
              >
                {result.following.length}명
              </strong>
              의 팔로잉 데이터가 있습니다.
              <br />
              아래 의심 항목은 데이터 구조가
              불완전한 계정입니다.
              <br />
              <br />
              <strong
                style={{
                  color: '#fbbf24'
                }}
              >
                ※ 이 목록만으로 실제 계정이
                비활성화되었다고 확정할 수는 없습니다.
              </strong>
            </div>

          </div>


          {/* =========================================
              의심 데이터
          ========================================= */}

          {result.followingSuspicious.length >
            0 && (
            <div
              style={{
                background: '#15151d',
                border:
                  '1px solid #3a3020',
                borderRadius: '20px',
                padding: '20px',
                marginBottom: '16px'
              }}
            >

              <h3
                style={{
                  marginTop: 0,
                  marginBottom: '8px'
                }}
              >
                ⚠️ 확인이 필요한 팔로잉
              </h3>


              <div
                style={{
                  color: '#fbbf24',
                  marginBottom: '16px'
                }}
              >
                {result.followingSuspicious.length}명
              </div>


              {result.followingSuspicious.map(
                (item) => (
                  <div
                    key={`${item.index}-${item.username}`}
                    style={{
                      padding:
                        '14px 0',
                      borderBottom:
                        '1px solid #23232d'
                    }}
                  >

                    <div
                      style={{
                        fontWeight: '700',
                        marginBottom:
                          '6px'
                      }}
                    >
                      @{item.username}
                    </div>

                    <div
                      style={{
                        color: '#a1a1aa',
                        fontSize: '13px',
                        lineHeight: 1.5
                      }}
                    >
                      {item.reasons.map(
                        (reason) => (
                          <div
                            key={reason}
                          >
                            • {reason}
                          </div>
                        )
                      )}
                    </div>

                  </div>
                )
              )}

            </div>
          )}


          {/* =========================================
              나를 팔로우하지 않는 사람
          ========================================= */}

          <div
            style={{
              background: '#15151d',
              border:
                '1px solid #23232d',
              borderRadius: '20px',
              padding: '20px',
              marginBottom: '16px'
            }}
          >

            <h3
              style={{
                marginTop: 0
              }}
            >
              나를 팔로우하지 않는 사람
            </h3>


            <div
              style={{
                color: '#9ca3af',
                marginBottom: '16px'
              }}
            >
              {result.notFollowingBack.length}
              명
            </div>


            {result.notFollowingBack.length ===
            0 ? (
              <p>
                모두 맞팔하고 있어요 🎉
              </p>
            ) : (
              result.notFollowingBack.map(
                (username) => (
                  <div
                    key={username}
                    style={{
                      padding:
                        '12px 0',
                      borderBottom:
                        '1px solid #23232d'
                    }}
                  >
                    @{username}
                  </div>
                )
              )
            )}

          </div>


          {/* =========================================
              내가 팔로우하지 않는 사람
          ========================================= */}

          <div
            style={{
              background: '#15151d',
              border:
                '1px solid #23232d',
              borderRadius: '20px',
              padding: '20px'
            }}
          >

            <h3
              style={{
                marginTop: 0
              }}
            >
              내가 팔로우하지 않는 사람
            </h3>


            <div
              style={{
                color: '#9ca3af',
                marginBottom: '16px'
              }}
            >
              {result.notFollowedByMe.length}
              명
            </div>


            {result.notFollowedByMe.map(
              (username) => (
                <div
                  key={username}
                  style={{
                    padding:
                      '12px 0',
                    borderBottom:
                      '1px solid #23232d'
                  }}
                >
                  @{username}
                </div>
              )
            )}

          </div>

        </div>
      )}

    </div>
  )
}


/*
========================================================
APP
========================================================
*/

export default function App() {
  const [page, setPage] =
    useState('what')


  const pages = {
    how1: {
      title: '1~2단계',

      steps: [
        {
          number: '1',
          title: '설정 및 활동',
          image: '/how/1.jpg',
          desc:
            '프로필 우측 상단 메뉴를 누르고 설정 및 활동으로 들어가세요.'
        },

        {
          number: '2',
          title: '계정 센터',
          image: '/how/2.jpg',
          desc:
            '설정 및 활동 화면에서 계정 센터를 선택하세요.'
        }
      ],

      next: 'how2'
    },


    how2: {
      title: '3~4단계',

      steps: [
        {
          number: '3',
          title: '내 정보 및 권한',
          image: '/how/3.jpg',
          desc:
            '계정 센터에서 내 정보 및 권한을 선택하세요.'
        },

        {
          number: '4',
          title: '내 정보 내보내기',
          image: '/how/4.jpg',
          desc:
            '내 정보 내보내기를 선택하세요.'
        }
      ],

      next: 'how3'
    },


    how3: {
      title: '5~6단계',

      steps: [
        {
          number: '5',
          title: '프로필 선택',
          image: '/how/5.jpg',
          desc:
            '데이터를 받을 인스타그램 프로필을 선택하세요.'
        },

        {
          number: '6',
          title: '기기로 내보내기',
          image: '/how/6.jpg',
          desc:
            '기기로 내보내기를 선택하세요.'
        }
      ],

      next: 'how4'
    },


    how4: {
      title: '7~8단계',

      steps: [
        {
          number: '7',
          title: '정보 맞춤 설정',
          image: '/how/7.jpg',
          desc:
            '팔로워 및 팔로잉만 체크하세요.'
        },

        {
          number: '8',
          title: '기간 선택',
          image: '/how/8.jpg',
          desc:
            '전체 기간을 선택하는 것을 추천합니다.'
        }
      ],

      next: 'how5'
    },


    how5: {
      title: '9~10단계',

      steps: [
        {
          number: '9',
          title: 'JSON 형식 선택',
          image: '/how/9.jpg',
          desc:
            '형식을 JSON으로 변경한 뒤 저장하세요.'
        },

        {
          number: '10',
          title: '이메일 확인',
          image: '/how/10.jpg',
          desc:
            '입력한 이메일 주소를 확인하세요.'
        }
      ],

      next: 'how6'
    },


    how6: {
      title: '11~12단계',

      steps: [
        {
          number: '11',
          title: '내보내기 요청',
          image: '/how/11.jpg',
          desc:
            '내보내기 버튼을 눌러 요청을 완료하세요.'
        },

        {
          number: '12',
          title: 'ZIP 파일 받기',
          image: '/how/12.jpg',
          desc:
            '이메일로 받은 ZIP 파일을 다운로드하세요.'
        }
      ],

      next: 'how7'
    },


    how7: {
      title: '13단계',

      steps: [
        {
          number: '13',
          title: 'FollowWatch에 업로드',
          image: '/how/13.jpg',
          desc:
            '다운로드한 ZIP 파일을 FollowWatch에 업로드하면 자동으로 분석됩니다.'
        }
      ],

      next: 'upload'
    }
  }


  if (page === 'what') {
    return (
      <What
        next={() =>
          setPage('how1')
        }
      />
    )
  }


  if (page === 'upload') {
    return <Upload />
  }


  const current = pages[page]


  return (
    <TutorialPage
      title={current.title}
      steps={current.steps}
      next={() =>
        setPage(current.next)
      }
    />
  )
}