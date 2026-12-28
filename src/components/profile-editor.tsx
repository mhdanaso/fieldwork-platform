"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, CircleCheck, LoaderCircle } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { errorText } from "@/lib/chain";
import { safeUrl } from "@/lib/data";

export type CommunityProfile = {
  id: string;
  display_name: string;
  bio: string;
  skills: string[];
  portfolio_url: string;
  availability: string;
};

function formValues(profile?: CommunityProfile) {
  return {
    name: profile?.display_name || "",
    bio: profile?.bio || "",
    skills: profile?.skills.join(", ") || "",
    portfolio: profile?.portfolio_url || "",
    availability: profile?.availability || "Open to a good project"
  };
}

export function ProfileEditor({ userId, profile, onSaved, onViewProfile }: {
  userId: string;
  profile?: CommunityProfile;
  onSaved: (profile: CommunityProfile) => void;
  onViewProfile: () => void;
}) {
  const [values, setValues] = useState(() => formValues(profile));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const edited = useRef(false);
  const inFlight = useRef(false);
  const confirmation = useRef<HTMLDivElement>(null);
  const failure = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A late profile read must never replace changes the person is typing.
    if (!edited.current && profile) setValues(formValues(profile));
  }, [profile]);

  useEffect(() => {
    if (saved) {
      confirmation.current?.focus({ preventScroll: true });
      confirmation.current?.scrollIntoView({ block: "nearest" });
    }
  }, [saved]);

  useEffect(() => {
    if (error) {
      failure.current?.focus({ preventScroll: true });
      failure.current?.scrollIntoView({ block: "nearest" });
    }
  }, [error]);

  function change(field: keyof typeof values, value: string) {
    edited.current = true;
    setValues(old => ({ ...old, [field]: value }));
    setSaved(false);
    setError("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const db = getSupabase();
      if (!db) throw new Error("The community database is not connected.");
      const portfolio = values.portfolio.trim();
      if (portfolio && !safeUrl(portfolio)) throw new Error("Use a complete http or https portfolio URL.");
      const payload = {
        id: userId,
        display_name: values.name.trim(),
        bio: values.bio.trim(),
        skills: values.skills.split(",").map(skill => skill.trim()).filter(Boolean).slice(0, 8),
        portfolio_url: portfolio,
        availability: values.availability
      };
      if (payload.display_name.length < 2 || !payload.bio || !payload.skills.length) {
        throw new Error("Add your display name, introduction, and at least one skill.");
      }
      const { data, error: saveError } = await db.from("profiles")
        .upsert(payload)
        .select("id,display_name,bio,skills,portfolio_url,availability")
        .single();
      if (saveError) throw saveError;
      if (!data || data.id !== userId) throw new Error("The database did not confirm your saved profile. Please try again.");

      const confirmed = data as CommunityProfile;
      edited.current = false;
      setValues(formValues(confirmed));
      onSaved(confirmed);
      setSaved(true);
    } catch (saveError) {
      setError(errorText(saveError));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return <form className="document-sheet profile-editor" onSubmit={save} aria-busy={saving}>
    <h2>A little about you.</h2>
    <p className="profile-introduction">This information will be public. Share only what you want other members to see.</p>
    <fieldset disabled={saving} className="profile-fields">
      <div className="field"><label htmlFor="profile-name">Display name</label><input id="profile-name" name="name" value={values.name} onChange={e => change("name", e.target.value)} required minLength={2} maxLength={60} autoComplete="nickname" /></div>
      <div className="field"><label htmlFor="profile-bio">What do you do?</label><textarea id="profile-bio" name="bio" value={values.bio} onChange={e => change("bio", e.target.value)} required maxLength={1000} /></div>
      <div className="field"><label htmlFor="profile-skills">Skills · separated by commas</label><input id="profile-skills" name="skills" value={values.skills} onChange={e => change("skills", e.target.value)} required maxLength={250} /><small>Choose up to eight skills that describe your work.</small></div>
      <div className="field"><label htmlFor="profile-url">Portfolio URL · optional</label><input id="profile-url" name="portfolio" type="url" value={values.portfolio} onChange={e => change("portfolio", e.target.value)} autoComplete="url" /></div>
      <div className="field"><label htmlFor="profile-availability">Availability</label><select id="profile-availability" name="availability" value={values.availability} onChange={e => change("availability", e.target.value)}><option>Open to a good project</option><option>Available next month</option><option>Not taking new work</option></select></div>
    </fieldset>
    <div className="profile-save-actions">
      <button className="button button-blue" type="submit" disabled={saving}>{saving ? <><LoaderCircle size={15} className="profile-saving-icon" aria-hidden="true" />Saving profile…</> : saved ? <><Check size={15} aria-hidden="true" />Profile saved</> : <>Save public profile <Check size={14} aria-hidden="true" /></>}</button>
      <span className="profile-save-hint">{saving ? "Waiting for the database to confirm your changes." : "Only saved changes appear in the community."}</span>
    </div>
    {error && <div ref={failure} tabIndex={-1} className="profile-save-error" role="alert"><strong>Your profile wasn’t saved.</strong><p>{error}</p><p>Your entries are still here. Check the message and try again.</p></div>}
    {saved && <div ref={confirmation} tabIndex={-1} className="profile-save-success" role="status" aria-live="polite" aria-atomic="true">
      <CircleCheck size={23} aria-hidden="true" />
      <div><h3>Your profile is saved.</h3><p>It’s live in the community. You can update it here whenever you need to.</p><button className="underlined-link" type="button" onClick={onViewProfile}>View profile in community <ArrowUpRight size={14} aria-hidden="true" /></button></div>
    </div>}
  </form>;
}
