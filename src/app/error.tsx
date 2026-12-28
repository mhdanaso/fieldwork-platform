"use client";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) { return <main id="main" className="error-page"><h1>A small interruption.</h1><p>This page couldn’t load. Try again; your saved example data will stay in this browser.</p><button className="button button-dark" onClick={reset}>Try again</button></main>; }
