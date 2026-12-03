import { useEffect, useMemo } from 'react'
import InviteCreator from './components/InviteCreator'
import InviteViewer from './components/InviteViewer'
import InvalidInvite from './components/InvalidInvite'
import { decodeInviteData, readInviteHash } from './utils/urlEncoding'

export default function App() {
  const { encoded, invite } = useMemo(() => {
    const hash = readInviteHash()
    return {
      encoded: hash,
      invite: hash ? decodeInviteData(hash) : null,
    }
  }, [])

  useEffect(() => {
    if (invite) {
      document.title = `Convite para ${invite.guestName} · bora.`
    }
  }, [invite])

  if (encoded === null) {
    return <InviteCreator />
  }

  if (!invite) {
    return <InvalidInvite />
  }

  return <InviteViewer invite={invite} />
}
