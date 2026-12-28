import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { mountFieldSense } from "@/fieldsense/engine";
import { sampleData } from "@/fieldsense/sample";
import logo from "@/fieldsense/fieldassist-logo.png";
import fieldSenseCss from "../fieldsense/fieldsense.css?url";

/** The FieldSense screens with invented people. Needs no sign-in and never contacts the database. */
export const Route = createFileRoute("/preview")({
  ssr: false,
  component: Preview,
  head: () => ({
    meta: [{ title: "FieldSense preview" }, { name: "robots", content: "noindex" }],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap" },
      { rel: "stylesheet", href: fieldSenseCss },
    ],
  }),
});

function Preview() {
  const [msg, setMsg] = useState("Preview with made-up people. Changes are not saved.");
  useEffect(() => {
    const engine = mountFieldSense(sampleData(), {
      nav: () => setMsg("Uploading data works only after signing in."),
      signOut: () => window.location.assign("/login"),
      setSegment: async () => {}, addComment: async () => {}, addAction: async () => `preview-${Date.now()}`, doneAction: async () => {},
    }, logo);
    return () => engine.destroy();
  }, []);
  return (
    <>
      <div className="ambient" aria-hidden="true"><i /><i /><i /><i /></div>
      <div id="app" />
      <div id="tip" className="tip" role="tooltip" hidden />
      <div id="toast" className="toast" role="status" hidden />
      <div role="note" style={{ position: "fixed", right: 16, bottom: 16, zIndex: 40, padding: "8px 14px", borderRadius: 999, background: "#1b2559", color: "#fff", font: "500 13px Barlow, sans-serif", boxShadow: "0 4px 16px rgba(0,0,0,.25)" }}>{msg}</div>
    </>
  );
}
