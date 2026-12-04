import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { hmsApi } from "../../redux/api/hmsApi";
import { apiClient } from "../../services/apiClient";

const loginSchema = Yup.object({
  hospitalCode: Yup.string().trim().required("Hospital code is required"),
  email: Yup.string().trim().email("Enter a valid email").required("Email is required"),
  password: Yup.string().required("Password is required")
});

const forgotSchema = Yup.object({
  hospitalCode: Yup.string().trim().required("Hospital code is required"),
  email: Yup.string().trim().email("Enter a valid email").required("Email is required")
});

function getErrorMessage(error, fallback) {
  return error?.response?.data?.error?.message || fallback;
}

export default function LoginPage() {
  const [forgotMode, setForgotMode] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.message || "");

  async function submitLogin(values, helpers) {
    setFormError("");
    try {
      await apiClient.post("/api/auth/login", {
        ...values,
        hospitalCode: values.hospitalCode.trim().toUpperCase(),
        email: values.email.trim().toLowerCase()
      });
      dispatch(hmsApi.util.invalidateTags(["Auth"]));
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, "Unable to sign in. Please try again."));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  async function submitForgotPassword(values, helpers) {
    setFormError("");
    setMessage("");
    try {
      const result = await apiClient.post("/api/auth/forgot-password", {
        hospitalCode: values.hospitalCode.trim().toUpperCase(),
        email: values.email.trim().toLowerCase()
      });
      setMessage(result.data.data.message);
    } catch (error) {
      setFormError(getErrorMessage(error, "Unable to request a password reset."));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <p className="eyebrow">Hospital operations</p>
        <h1 className="h3 mb-2">{forgotMode ? "Reset your password" : "Sign in to HMS"}</h1>
        <p className="text-muted mb-4">
          {forgotMode ? "Enter the hospital code and account email." : "Use your hospital account to continue."}
        </p>

        {formError && <div className="alert alert-danger" role="alert">{formError}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}
        {message && <div className="alert alert-success" role="status">{message}</div>}

        {forgotMode ? (
          <Formik
            initialValues={{ hospitalCode: "", email: "" }}
            validationSchema={forgotSchema}
            onSubmit={submitForgotPassword}
          >
            {({ isSubmitting }) => (
              <Form noValidate>
                <div className="mb-3">
                  <label className="form-label" htmlFor="forgot-hospital">Hospital code</label>
                  <Field id="forgot-hospital" name="hospitalCode" className="form-control" autoComplete="organization" />
                  <ErrorMessage name="hospitalCode" component="div" className="field-error" />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="forgot-email">Email</label>
                  <Field id="forgot-email" name="email" type="email" className="form-control" autoComplete="email" />
                  <ErrorMessage name="email" component="div" className="field-error" />
                </div>
                <button className="btn btn-primary w-100" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Sending..." : "Send reset link"}
                </button>
              </Form>
            )}
          </Formik>
        ) : (
          <Formik
            initialValues={{ hospitalCode: "", email: "", password: "" }}
            validationSchema={loginSchema}
            onSubmit={submitLogin}
          >
            {({ isSubmitting }) => (
              <Form noValidate>
                <div className="mb-3">
                  <label className="form-label" htmlFor="hospitalCode">Hospital code</label>
                  <Field id="hospitalCode" name="hospitalCode" className="form-control" autoComplete="organization" />
                  <ErrorMessage name="hospitalCode" component="div" className="field-error" />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="email">Email</label>
                  <Field id="email" name="email" type="email" className="form-control" autoComplete="username" />
                  <ErrorMessage name="email" component="div" className="field-error" />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="password">Password</label>
                  <Field id="password" name="password" type="password" className="form-control" autoComplete="current-password" />
                  <ErrorMessage name="password" component="div" className="field-error" />
                </div>
                <button className="btn btn-primary w-100" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Signing in..." : "Sign in"}
                </button>
              </Form>
            )}
          </Formik>
        )}

        <button
          type="button"
          className="btn btn-link px-0 mt-3"
          onClick={() => {
            setForgotMode((current) => !current);
            setFormError("");
            setMessage("");
          }}
        >
          {forgotMode ? "Back to sign in" : "Forgot password?"}
        </button>
        {!forgotMode && (
          <div className="small text-muted mt-2">
            New hospital? <Link to="/register">Register here</Link>
          </div>
        )}
        <div className="small text-muted mt-2"><Link to="/login">Hospital Management System</Link></div>
      </section>
    </main>
  );
}
