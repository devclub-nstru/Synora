"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AnimatedButton } from "../../components/ui/animated-button";

const content = {
  login: {
    title: "Log in",
    action: "Log in",
    description: "Enter your email and password.",
  },
  register: {
    title: "Create an account",
    action: "Register",
    description: "Enter your details to get started.",
  },
  resend: {
    title: "Resend verification email",
    action: "Send email",
    description: "Enter the email address used to register.",
  },
};

function validate(mode, values) {
  const errors = {};
  if (
    mode === "register" &&
    (values.name.trim().length < 2 || values.name.trim().length > 150)
  ) {
    errors.name = "Enter a name between 2 and 150 characters.";
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) ||
    values.email.trim().length > 254
  ) {
    errors.email = "Enter a valid email address of up to 254 characters.";
  }
  if (mode !== "resend") {
    const min = mode === "register" ? 8 : 1;
    if (values.password.length < min || values.password.length > 72) {
      errors.password =
        mode === "register"
          ? "Use 8 to 72 characters."
          : "Enter a password of up to 72 characters.";
    }
  }
  return errors;
}

// onSubmit receives the selected mode and its form values. It may return a
// message or throw an Error to display feedback.
export default function AccountForms({ onSubmit, initialMode = "login" }) {
  const [mode, setMode] = useState(
    initialMode in content ? initialMode : "login",
  );
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function changeMode(next) {
    setMode(next);
    setValues((v) => ({ ...v, password: "" }));
    setErrors({});
    setFeedback(null);
    setShowPassword(false);
  }

  function field(name, label, props) {
    const errorId = `account-${name}-error`;
    return (
      <div className="account-field">
        <label htmlFor={`account-${name}`}>{label}</label>
        <div className="account-input">
          <input
            id={`account-${name}`}
            {...props}
            value={values[name]}
            aria-invalid={!!errors[name]}
            aria-describedby={errors[name] ? errorId : undefined}
            onChange={(e) => {
              setValues((v) => ({ ...v, [name]: e.target.value }));
              setErrors((v) => ({ ...v, [name]: undefined }));
            }}
          />
          {name === "password" && (
            <button
              type="button"
              className="account-reveal"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
        </div>
        {errors[name] && (
          <small id={errorId} className="account-field-error">
            {errors[name]}
          </small>
        )}
      </div>
    );
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const next = validate(mode, values);
    setErrors(next);
    setFeedback(null);
    if (Object.keys(next).length) return;
    if (!onSubmit) {
      setFeedback({
        error: true,
        text: "Form submission is not connected yet.",
      });
      return;
    }
    const payload = { email: values.email.trim() };
    if (mode === "register") payload.name = values.name.trim();
    if (mode !== "resend") payload.password = values.password;
    setBusy(true);
    try {
      const message = await onSubmit(mode, payload);
      setFeedback({ error: false, text: message || "Request completed." });
      setValues((v) => ({ ...v, password: "" }));
    } catch (error) {
      setFeedback({
        error: true,
        text: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="account-card">
      <div className="account-heading">
        <h1>{content[mode].title}</h1>
        <p>{content[mode].description}</p>
      </div>
      <form className="form" noValidate onSubmit={submit} aria-busy={busy}>
        {mode === "register" &&
          field("name", "Full name", { autoComplete: "name" })}
        {field("email", "Email address", {
          type: "email",
          autoComplete: "email",
        })}
        {mode !== "resend" &&
          field("password", "Password", {
            type: showPassword ? "text" : "password",
            autoComplete:
              mode === "register" ? "new-password" : "current-password",
          })}
        {feedback && (
          <div
            role={feedback.error ? "alert" : "status"}
            className={feedback.error ? "error" : "account-success"}
          >
            {feedback.text}
          </div>
        )}
        <AnimatedButton
          className="primary"
          type="submit"
          disabled={busy}
          showArrow
        >
          {busy ? "Please wait…" : content[mode].action}
        </AnimatedButton>
      </form>
      <div className="account-links" aria-label="Account options">
        {Object.entries(content)
          .filter(([key]) => key !== mode)
          .map(([key, item]) => (
            <button
              type="button"
              className="text-button"
              key={key}
              disabled={busy}
              onClick={() => changeMode(key)}
            >
              {item.title}
            </button>
          ))}
      </div>
    </section>
  );
}
