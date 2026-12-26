import { useState } from "react";

const LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // without 0 O 1 l I, which look alike

function makePassword(): string {
  const numbers = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(numbers, (n) => LETTERS[n % LETTERS.length]).join("");
}

/** The password is visible, because the admin has to give it to the user */
export function PasswordField({
  value,
  onChange,
}: {
  value: string;
  onChange: (password: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const change = (password: string) => {
    setCopied(false);
    onChange(password);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div>
      <label className="field-label">
        Password
        <input
          className="field"
          type="text"
          autoComplete="off"
          spellCheck={false}
          required
          minLength={8}
          maxLength={72}
          placeholder="At least 8 characters"
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          className="btn-light flex-1"
          onClick={() => change(makePassword())}
        >
          Make one for me
        </button>
        <button
          type="button"
          className="btn-light flex-1"
          disabled={!value}
          onClick={copy}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
