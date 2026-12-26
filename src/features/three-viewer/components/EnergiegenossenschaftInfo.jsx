import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { nearestCooperatives } from '@/features/three-viewer/utils/geoUtils'
import { Box } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

const BBE_MAP_URL = 'https://www.buendnis-buergerenergie.de/karte'

function cooperativeUrl(coop) {
  if (!coop.website) return BBE_MAP_URL
  try {
    const url = new URL(coop.website)
    url.searchParams.set('ref', 'openpv.de')
    return url.toString()
  } catch {
    return BBE_MAP_URL
  }
}

/**
 * Shows the two nearest Energiegenossenschaften for the simulated location.
 * Hidden when the BBE snapshot file is unavailable.
 */
export const EnergiegenossenschaftInfo = ({ geoLocation }) => {
  const { t } = useTranslation()
  const [cooperatives, setCooperatives] = useState(null)
  const [isOpenHelp, setIsOpenHelp] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/data/energiegenossenschaften.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setCooperatives(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const lon = Number(geoLocation?.lon)
  const lat = Number(geoLocation?.lat)
  if (!cooperatives || !Number.isFinite(lon) || !Number.isFinite(lat)) {
    return null
  }

  const nearest = nearestCooperatives(cooperatives, lon, lat)
  if (nearest.length === 0) return null

  return (
    <Box
      className='energiegenossenschaft-info'
      backgroundColor='rgba(245, 245, 245, 0.92)'
      borderRadius='8px'
      boxShadow='0 2px 8px rgba(0, 0, 0, 0.2)'
      padding='8px 12px'
      width='220px'
      pointerEvents='auto'
      fontSize='xs'
    >
      <Box fontWeight='bold' mb='2px'>
        {t('energiegenossenschaft.heading')}{' '}
        <Box
          as='button'
          type='button'
          aria-label={t('energiegenossenschaft.help.title')}
          onClick={() => setIsOpenHelp(true)}
          border='1px solid currentColor'
          borderRadius='full'
          width='14px'
          height='14px'
          lineHeight='1'
          fontSize='10px'
          display='inline-flex'
          alignItems='center'
          justifyContent='center'
          verticalAlign='middle'
          cursor='pointer'
          backgroundColor='transparent'
        >
          ?
        </Box>
      </Box>
      {nearest.map((coop) => {
        const label = `${coop.city ? `${coop.city} – ` : ''}${coop.name}`
        return (
          <Box key={coop.uid} mb='2px'>
            <a
              href={cooperativeUrl(coop)}
              target='_blank'
              rel='noopener noreferrer'
              title={label}
              style={{
                display: 'block',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: '#1a5fb4',
                textDecoration: 'underline',
              }}
            >
              {label}
            </a>
          </Box>
        )
      })}
      <DialogRoot open={isOpenHelp} onOpenChange={(e) => setIsOpenHelp(e.open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('energiegenossenschaft.help.title')}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p>
              <Trans
                i18nKey='energiegenossenschaft.help.text'
                components={{
                  bbe: (
                    <a
                      href='https://www.buendnis-buergerenergie.de/karte/'
                      target='_blank'
                      rel='noopener noreferrer'
                      style={{ color: '#1a5fb4', textDecoration: 'underline' }}
                    />
                  ),
                }}
              />
            </p>
          </DialogBody>
          <DialogCloseTrigger />
        </DialogContent>
      </DialogRoot>
    </Box>
  )
}
