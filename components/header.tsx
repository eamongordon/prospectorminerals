import { Suspense } from 'react';
import HeaderContent from './header-content';
import { getSession } from "@/lib/auth";
import { ModalProvider } from './modal/provider';

// Reads the session, so it streams in at request time while the rest of the page is served from cache.
async function HeaderWithSession() {
  const session = await getSession();
  const userData = session?.user ? {
    name: session.user.name,
    image: session.user.image,
    email: session.user.email
  } : undefined;

  return <HeaderContent userData={userData} />;
}

export default function Header() {
  return (
    <Suspense fallback={<ModalProvider><HeaderContent pending /></ModalProvider>}>
      <ModalProvider>
        <HeaderWithSession />
      </ModalProvider>
    </Suspense>
  );
}
