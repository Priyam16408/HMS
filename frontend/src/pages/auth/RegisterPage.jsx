import { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../../services/apiClient";

const schema = Yup.object({
  hospitalName: Yup.string().trim().max(160).required("Hospital name is required"),
  hospitalCode: Yup.string()
    .trim()
    .matches(/^[A-Za-z0-9_-]{2,24}$/, "Use 2-24 letters, numbers, hyphens, or underscores")
    .required("Hospital code is required"),
  firstName: Yup.string().trim().max(80).required("First name is required"),
  lastName: Yup.string().trim().max(80).required("Last name is required"),
  email: Yup.string().trim().email("Enter a valid email").max(254).required("Email is required"),
  phone: Yup.string().trim().max(30),
  password: Yup.string()
    .min(12, "Use at least 12 characters")
    .max(72, "Password must not exceed 72 characters")
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords must match")
    .required("Please confirm your password")
});

function getErrorMessage(error) {
  return error?.response?.data?.error?.message || "Unable to register the hospital. Please try again.";
}

export default function RegisterPage() {
  const [formError, setFormError] = useState("");
  const navigate = useNavigate();

  async function submitRegistration(values, helpers) {
    setFormError("");
    try {
      const result = await apiClient.post("/api/auth/register", {
        hospitalName: values.hospitalName.trim(),
        hospitalCode: values.hospitalCode.trim().toUpperCase(),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        password: values.password
      });
      navigate("/login", {
        replace: true,
        state: {
          message: `${result.data.data.message} Your hospital code is ${result.data.data.hospitalCode}.`
        }
      });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      helpers.setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <p className="eyebrow">Hospital operations</p>
        <h1 className="h3 mb-2">Register your hospital</h1>
        <p className="text-muted mb-4">
          Create a hospital workspace and its first administrator account.
        </p>

        {formError && <div className="alert alert-danger" role="alert">{formError}</div>}

        <Formik
          initialValues={{
            hospitalName: "",
            hospitalCode: "",
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            password: "",
            confirmPassword: ""
          }}
          validationSchema={schema}
          onSubmit={submitRegistration}
        >
          {({ isSubmitting }) => (
            <Form noValidate>
              <div className="mb-3">
                <label className="form-label" htmlFor="hospitalName">Hospital name</label>
                <Field id="hospitalName" name="hospitalName" className="form-control" autoComplete="organization" />
                <ErrorMessage name="hospitalName" component="div" className="field-error" />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="hospitalCode">Hospital code</label>
                <Field id="hospitalCode" name="hospitalCode" className="form-control" autoComplete="off" />
                <div className="form-text">You will use this code when signing in.</div>
                <ErrorMessage name="hospitalCode" component="div" className="field-error" />
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label" htmlFor="firstName">Administrator first name</label>
                  <Field id="firstName" name="firstName" className="form-control" autoComplete="given-name" />
                  <ErrorMessage name="firstName" component="div" className="field-error" />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label" htmlFor="lastName">Administrator last name</label>
                  <Field id="lastName" name="lastName" className="form-control" autoComplete="family-name" />
                  <ErrorMessage name="lastName" component="div" className="field-error" />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="email">Administrator email</label>
                <Field id="email" name="email" type="email" className="form-control" autoComplete="email" />
                <ErrorMessage name="email" component="div" className="field-error" />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="phone">Phone (optional)</label>
                <Field id="phone" name="phone" type="tel" className="form-control" autoComplete="tel" />
                <ErrorMessage name="phone" component="div" className="field-error" />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="password">Password</label>
                <Field id="password" name="password" type="password" className="form-control" autoComplete="new-password" />
                <div className="form-text">Use at least 12 characters.</div>
                <ErrorMessage name="password" component="div" className="field-error" />
              </div>
              <div className="mb-3">
                <label className="form-label" htmlFor="confirmPassword">Confirm password</label>
                <Field id="confirmPassword" name="confirmPassword" type="password" className="form-control" autoComplete="new-password" />
                <ErrorMessage name="confirmPassword" component="div" className="field-error" />
              </div>
              <button className="btn btn-primary w-100" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Registering..." : "Register hospital"}
              </button>
            </Form>
          )}
        </Formik>

        <div className="small text-muted mt-3">
          Already registered? <Link to="/login">Sign in</Link>
        </div>
      </section>
    </main>
  );
}
