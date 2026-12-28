"use client";

import { useState } from "react";
import ErrorCard from "@/components/ErrorCard";
import { postJson, toApiError, type ApiError } from "@/lib/api";
import { focusOnMount } from "@/lib/focus";
import type { Domain, Grade } from "@/lib/types";

const MAX_CHARS = 3000;

type Grading = { status: "idle" } | { status: "grading" } | { status: "error"; error: ApiError };

interface Props {
  resourceId: string;
  domain: Domain;
  onGraded: (grade: Grade) => void;
}

const FIELD_CLASS =
  "w-full rounded-xl border-2 border-slate-200 p-3 text-base outline-none placeholder:text-slate-500 focus:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-300 disabled:opacity-60";

export default function FriendStep({ resourceId, domain, onGraded }: Props) {
  const [toldFriend, setToldFriend] = useState("");
  const [reaction, setReaction] = useState("");
  const [grading, setGrading] = useState<Grading>({ status: "idle" });
  const busy = grading.status === "grading";
  const ready = toldFriend.trim() !== "" && reaction.trim() !== "";

  async function submit() {
    setGrading({ status: "grading" });
    try {
      const { grade } = await postJson<{ grade: Grade }>("/api/grade-friend", { resourceId, toldFriend, reaction });
      onGraded(grade);
    } catch (err) {
      setGrading({ status: "error", error: toApiError(err) });
    }
  }

  return (
    <form
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !busy) void submit();
      }}
    >
      <p className="text-sm font-bold uppercase tracking-wide text-slate-500">Tell a friend</p>
      <h2 ref={focusOnMount} tabIndex={-1} className="text-xl font-extrabold leading-snug outline-none">
        Teach it to someone, then tell us how it went.
      </h2>
      <p className="text-sm text-slate-600">
        We can&apos;t check the conversation, so this is graded on how clearly you explained it and the effort you put in.
      </p>
      <div className="space-y-2">
        <label htmlFor="told-friend" className="font-bold">
          What did you tell your friend?
        </label>
        <textarea
          id="told-friend"
          value={toldFriend}
          onChange={(e) => setToldFriend(e.target.value)}
          maxLength={MAX_CHARS}
          rows={5}
          disabled={busy}
          placeholder="Write it the way you said it…"
          className={FIELD_CLASS}
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="friend-reaction" className="font-bold">
          How did they react?
        </label>
        <textarea
          id="friend-reaction"
          value={reaction}
          onChange={(e) => setReaction(e.target.value)}
          maxLength={MAX_CHARS}
          rows={3}
          disabled={busy}
          placeholder="Did they ask a question, push back, or share an example?"
          className={FIELD_CLASS}
        />
      </div>
      <button
        type="submit"
        disabled={!ready || busy}
        className="rounded-full px-6 py-3 font-extrabold text-white shadow-md transition enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
        style={{ backgroundColor: domain.color }}
      >
        {busy ? "Grading…" : "Submit"}
      </button>
      {grading.status === "error" && (
        <div className="space-y-2">
          <ErrorCard error={grading.error} />
          <p className="text-sm text-slate-600">Your text is still here; submit again when ready.</p>
        </div>
      )}
    </form>
  );
}
