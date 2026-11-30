import { ErrorMessage, Field, FieldArray, Form, Formik } from "formik";
import * as Yup from "yup";

const phonePattern = /^[+()\d.\-\s]+$/;
const schema = Yup.object({
  firstName: Yup.string().trim().required("First name is required").max(80),
  lastName: Yup.string().trim().required("Last name is required").max(80),
  preferredName: Yup.string().max(80),
  dateOfBirth: Yup.date()
    .transform((value, originalValue) => originalValue === "" ? null : value)
    .nullable()
    .max(new Date(), "Date of birth cannot be in the future"),
  sexAtBirth: Yup.string().oneOf(["female", "male", "intersex", "unknown"]).required(),
  genderIdentity: Yup.string().max(80),
  bloodGroup: Yup.string().required(),
  phone: Yup.string().max(30).matches(phonePattern, "Enter a valid phone number"),
  alternatePhone: Yup.string().max(30).matches(phonePattern, "Enter a valid phone number"),
  email: Yup.string().email("Enter a valid email").max(254),
  address: Yup.object({
    line1: Yup.string().max(160),
    line2: Yup.string().max(160),
    city: Yup.string().max(100),
    state: Yup.string().max(100),
    postalCode: Yup.string().max(20),
    country: Yup.string().max(100)
  }),
  emergencyContacts: Yup.array().of(Yup.object({
    name: Yup.string().trim().required("Contact name is required").max(120),
    relationship: Yup.string().max(60),
    phone: Yup.string().trim().required("Contact phone is required").max(30).matches(phonePattern, "Enter a valid phone number"),
    email: Yup.string().email("Enter a valid email").max(254)
  })).max(5),
  allergies: Yup.array().of(Yup.object({
    substance: Yup.string().trim().required("Substance is required").max(120),
    reaction: Yup.string().max(300),
    severity: Yup.string().oneOf(["unknown", "mild", "moderate", "severe"])
  })).max(100),
  medicalHistory: Yup.array().of(Yup.object({
    condition: Yup.string().trim().required("Condition is required").max(160),
    notes: Yup.string().max(1000)
  })).max(100)
}).test("contact-method", function (values) {
  return Boolean(values?.phone || values?.email || values?.emergencyContacts?.length)
    ? true
    : this.createError({ path: "phone", message: "Provide a phone, email, or an emergency contact" });
});

function emptyPatient() {
  return {
    firstName: "",
    lastName: "",
    preferredName: "",
    dateOfBirth: "",
    sexAtBirth: "unknown",
    genderIdentity: "",
    bloodGroup: "unknown",
    phone: "",
    alternatePhone: "",
    email: "",
    address: { line1: "", line2: "", city: "", state: "", postalCode: "", country: "" },
    emergencyContacts: [],
    allergies: [],
    medicalHistory: []
  };
}

function initialPatient(patient) {
  if (!patient) return emptyPatient();
  return {
    ...emptyPatient(),
    ...patient,
    departmentId: patient.departmentIds?.[0]?._id || "",
    dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.slice(0, 10) : "",
    address: { ...emptyPatient().address, ...patient.address },
    emergencyContacts: patient.emergencyContacts || [],
    allergies: patient.allergies || [],
    medicalHistory: patient.medicalHistory || []
  };
}

function TextField({ name, label, type = "text", required = false, ...props }) {
  const id = `patient-${name.replaceAll(".", "-")}`;
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}{required && <span className="required-mark"> *</span>}</label>
      <Field id={id} name={name} type={type} className="form-control" {...props} />
      <ErrorMessage name={name} component="div" className="field-error" />
    </div>
  );
}

function SelectField({ name, label, children }) {
  const id = `patient-${name}`;
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}</label>
      <Field as="select" id={id} name={name} className="form-select">{children}</Field>
      <ErrorMessage name={name} component="div" className="field-error" />
    </div>
  );
}

export default function PatientForm({ patient, departments = [], onSubmit, onCancel, submitting = false, submitLabel }) {
  const isEditing = Boolean(patient);
  return (
    <Formik
      key={patient?._id || "new-patient"}
      initialValues={initialPatient(patient)}
      validationSchema={schema}
      onSubmit={async (values, helpers) => {
        const payload = {
          ...values,
          dateOfBirth: values.dateOfBirth || null,
          email: values.email?.trim().toLowerCase() || "",
          emergencyContacts: values.emergencyContacts.map((contact) => ({
            ...contact,
            email: contact.email?.trim().toLowerCase() || ""
          }))
        };
        await onSubmit(payload, helpers);
      }}
    >
      {({ isSubmitting, values }) => (
        <Form noValidate>
          <section className="patient-form-section">
            <h3>Demographics</h3>
            <div className="patient-form-grid">
              <TextField name="firstName" label="First name" required autoComplete="given-name" />
              <TextField name="lastName" label="Last name" required autoComplete="family-name" />
              <TextField name="preferredName" label="Preferred name" />
              <TextField name="dateOfBirth" label="Date of birth" type="date" />
              <SelectField name="sexAtBirth" label="Sex at birth">
                <option value="unknown">Unknown / not recorded</option>
                <option value="female">Female</option><option value="male">Male</option><option value="intersex">Intersex</option>
              </SelectField>
              <TextField name="genderIdentity" label="Gender identity" />
              <SelectField name="bloodGroup" label="Blood group">
                {["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bloodGroup) => (
                  <option value={bloodGroup} key={bloodGroup}>{bloodGroup === "unknown" ? "Unknown" : bloodGroup}</option>
                ))}
              </SelectField>
              {!isEditing && departments.length > 0 && (
                <SelectField name="departmentId" label="Registering department">
                  <option value="">No department</option>
                  {departments.map((department) => (
                    <option value={department._id} key={department._id}>{department.name}</option>
                  ))}
                </SelectField>
              )}
            </div>
          </section>

          <section className="patient-form-section">
            <h3>Contact details</h3>
            <div className="patient-form-grid">
              <TextField name="phone" label="Phone" autoComplete="tel" />
              <TextField name="alternatePhone" label="Alternate phone" />
              <TextField name="email" label="Email" type="email" autoComplete="email" />
              <TextField name="address.line1" label="Address line 1" autoComplete="address-line1" />
              <TextField name="address.line2" label="Address line 2" autoComplete="address-line2" />
              <TextField name="address.city" label="City" autoComplete="address-level2" />
              <TextField name="address.state" label="State / province" autoComplete="address-level1" />
              <TextField name="address.postalCode" label="Postal code" autoComplete="postal-code" />
              <TextField name="address.country" label="Country" autoComplete="country-name" />
            </div>
          </section>

          <section className="patient-form-section">
            <FieldArray name="emergencyContacts">
              {({ push, remove }) => (
                <>
                  <div className="patient-form-section-heading">
                    <h3>Emergency contacts</h3>
                    <button className="btn btn-sm btn-outline-primary" type="button" disabled={values.emergencyContacts.length >= 5} onClick={() => push({ name: "", relationship: "", phone: "", email: "" })}>
                      Add contact
                    </button>
                  </div>
                  {values.emergencyContacts.map((contact, index) => (
                    <div className="repeater-card" key={`contact-${index}`}>
                      <div className="patient-form-grid">
                        <TextField name={`emergencyContacts.${index}.name`} label="Name" required />
                        <TextField name={`emergencyContacts.${index}.relationship`} label="Relationship" />
                        <TextField name={`emergencyContacts.${index}.phone`} label="Phone" required />
                        <TextField name={`emergencyContacts.${index}.email`} label="Email" type="email" />
                      </div>
                      <button className="btn btn-sm btn-link text-danger mt-2" type="button" onClick={() => remove(index)}>Remove contact</button>
                    </div>
                  ))}
                  {values.emergencyContacts.length === 0 && <p className="text-muted small">No emergency contacts recorded.</p>}
                </>
              )}
            </FieldArray>
          </section>

          <section className="patient-form-section">
            <FieldArray name="allergies">
              {({ push, remove }) => (
                <>
                  <div className="patient-form-section-heading">
                    <h3>Allergies</h3>
                    <button className="btn btn-sm btn-outline-primary" type="button" disabled={values.allergies.length >= 100} onClick={() => push({ substance: "", reaction: "", severity: "unknown" })}>
                      Add allergy
                    </button>
                  </div>
                  {values.allergies.map((allergy, index) => (
                    <div className="repeater-card" key={`allergy-${index}`}>
                      <div className="patient-form-grid">
                        <TextField name={`allergies.${index}.substance`} label="Substance" required />
                        <TextField name={`allergies.${index}.reaction`} label="Reaction" />
                        <SelectField name={`allergies.${index}.severity`} label="Severity">
                          <option value="unknown">Unknown</option><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option>
                        </SelectField>
                      </div>
                      <button className="btn btn-sm btn-link text-danger mt-2" type="button" onClick={() => remove(index)}>Remove allergy</button>
                    </div>
                  ))}
                  {values.allergies.length === 0 && <p className="text-muted small">No known allergies recorded.</p>}
                </>
              )}
            </FieldArray>
          </section>

          <section className="patient-form-section">
            <FieldArray name="medicalHistory">
              {({ push, remove }) => (
                <>
                  <div className="patient-form-section-heading">
                    <h3>Medical history</h3>
                    <button className="btn btn-sm btn-outline-primary" type="button" disabled={values.medicalHistory.length >= 100} onClick={() => push({ condition: "", notes: "" })}>
                      Add history item
                    </button>
                  </div>
                  {values.medicalHistory.map((item, index) => (
                    <div className="repeater-card" key={`history-${index}`}>
                      <div className="patient-form-grid">
                        <TextField name={`medicalHistory.${index}.condition`} label="Condition" required />
                        <TextField name={`medicalHistory.${index}.notes`} label="Notes" />
                      </div>
                      <button className="btn btn-sm btn-link text-danger mt-2" type="button" onClick={() => remove(index)}>Remove history item</button>
                    </div>
                  ))}
                  {values.medicalHistory.length === 0 && <p className="text-muted small">No medical history recorded.</p>}
                </>
              )}
            </FieldArray>
          </section>

          <ErrorMessage name="contact-method" component="div" className="field-error mb-3" />
          <div className="d-flex gap-2">
            <button className="btn btn-primary" type="submit" disabled={isSubmitting || submitting}>
              {isSubmitting || submitting ? "Saving..." : submitLabel || (isEditing ? "Save patient" : "Register patient")}
            </button>
            {onCancel && <button className="btn btn-outline-secondary" type="button" onClick={onCancel}>Cancel</button>}
          </div>
        </Form>
      )}
    </Formik>
  );
}
