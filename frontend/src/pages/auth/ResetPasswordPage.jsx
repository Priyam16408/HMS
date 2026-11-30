import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useResetPasswordMutation } from "../../redux/api/hmsApi";

const schema = Yup.object({
  password: Yup.string().min(12, "Use at least 12 characters").required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords must match")
    .required("Please confirm your password")
});

export default function ResetPasswordPage() {
  const token = new URLSearchParams(useLocation().search).get("token");
  const [errorMessage, setErrorMessage] = useState("");
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const navigate = useNavigate();

  async function submit(values, helpers) {
    setErrorMessage("");
    try {
      await resetPassword({ token, password: values.password }).unwrap();
      navigate("/login", { replace: true, state: { message: "Password reset successfully." } });
    } catch (error) {
      setErrorMessage(error?.data?.error?.message || "Unable to reset the password.");
    } finally {
      helpers.setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1 className="h3 mb-2">Choose a new password</h1>
        {!token ? (
          <div className="alert alert-danger">This reset link is invalid or missing.</div>
        ) : (
          <>
            <p className="text-muted mb-4">Use at least 12 characters. The link can only be used once.</p>
            {errorMessage && <div className="alert alert-danger" role="alert">{errorMessage}</div>}
            <Formik
              initialValues={{ password: "", confirmPassword: "" }}
              validationSchema={schema}
              onSubmit={submit}
            >
              {({ isSubmitting }) => (
                <Form noValidate>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="new-password">New password</label>
                    <Field id="new-password" name="password" type="password" className="form-control" autoComplete="new-password" />
                    <ErrorMessage name="password" component="div" className="field-error" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="confirm-password">Confirm password</label>
                    <Field id="confirm-password" name="confirmPassword" type="password" className="form-control" autoComplete="new-password" />
                    <ErrorMessage name="confirmPassword" component="div" className="field-error" />
                  </div>
                  <button className="btn btn-primary w-100" type="submit" disabled={isSubmitting || isLoading}>
                    {isSubmitting || isLoading ? "Saving..." : "Reset password"}
                  </button>
                </Form>
              )}
            </Formik>
          </>
        )}
        <Link className="d-inline-block mt-3" to="/login">Back to sign in</Link>
      </section>
    </main>
  );
}
