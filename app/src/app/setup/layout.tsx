// Frame for first-run setup: the same phone-width column as the app, without the tab bar,
// because the rest of the app is not open yet.
export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-md px-5 pb-12 pt-8">{children}</div>;
}
