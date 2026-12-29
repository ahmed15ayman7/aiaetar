import NotFound from "./(app)/not-found";

// An address no page of the dashboard answers: it matches no layout, so it is drawn without the shell.
export default function RootNotFound() {
  return <NotFound full />;
}
