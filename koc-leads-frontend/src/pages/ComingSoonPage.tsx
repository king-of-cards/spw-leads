export function ComingSoonPage({ title, text = 'This screen is not built yet.' }: { title: string; text?: string }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="card text-body">{text}</p>
    </>
  )
}
