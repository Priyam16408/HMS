import {
  r,
  G as V,
  H as W,
  I as X,
  p as Y,
  d as Z,
  j as e,
  J as ee,
  K as te,
  E as se,
  m as ae,
  l as ne,
  L as T,
  h as ie,
  W as h,
} from "./index-CxVdLE4p.js";
import { P as re } from "./PageHeader-DaSFkCbz.js";
import { P as le } from "./PatientForm-BzQgsvYB.js";
const ce = 20;
function G(n) {
  return n
    ? new Intl.DateTimeFormat(void 0, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(n))
    : "—";
}
function I(n, i) {
  var l, c;
  return (
    ((c = (l = n == null ? void 0 : n.data) == null ? void 0 : l.error) == null
      ? void 0
      : c.message) || i
  );
}
function ue() {
  var D, U, B, E, R;
  const [n, i] = r.useState(1),
    [l, c] = r.useState(""),
    [N, u] = r.useState(""),
    [y, S] = r.useState(""),
    [P, w] = r.useState(""),
    [m, C] = r.useState(""),
    [x, A] = r.useState(""),
    [k, j] = r.useState(!1),
    {
      data: o,
      isLoading: H,
      isFetching: p,
      error: g,
      refetch: L,
    } = V({
      page: n,
      limit: ce,
      search: N || void 0,
      sexAtBirth: y || void 0,
      bloodGroup: P || void 0,
      createdFrom: m || void 0,
      createdTo: x || void 0,
    }),
    [$, { isLoading: M }] = W(),
    [_] = X(),
    { data: b } = Y(),
    q =
      ((D = b == null ? void 0 : b.data) == null ? void 0 : D.departments) ||
      [],
    { data: f } = Z(),
    a =
      (B = (U = f == null ? void 0 : f.data) == null ? void 0 : U.user) == null
        ? void 0
        : B.role,
    O =
      (a == null ? void 0 : a.isSystemAdmin) ||
      ((E = a == null ? void 0 : a.permissions) == null
        ? void 0
        : E.some((t) => t.module === "patients" && t.action === "create")),
    Q =
      (a == null ? void 0 : a.isSystemAdmin) ||
      ((R = a == null ? void 0 : a.permissions) == null
        ? void 0
        : R.some((t) => t.module === "patients" && t.action === "delete")),
    F = (o == null ? void 0 : o.data) || [],
    s = o == null ? void 0 : o.meta;
  r.useEffect(() => {
    const t = setTimeout(() => {
      (u(l.trim()), i(1));
    }, 250);
    return () => clearTimeout(t);
  }, [l]);
  function z() {
    (c(""), u(""), S(""), w(""), C(""), A(""), i(1));
  }
  async function J(t, d) {
    try {
      const v = await $(t).unwrap();
      (h.success(`Patient registered. UHID: ${v.data.patient.uhid}`),
        d.resetForm(),
        j(!1),
        i(1),
        u(""),
        c(""));
    } catch (v) {
      h.error(I(v, "Unable to register patient."));
    } finally {
      d.setSubmitting(!1);
    }
  }
  async function K(t) {
    if (
      window.confirm(
        `Archive patient ${t.uhid}? Their record will be hidden from standard searches.`,
      )
    )
      try {
        (await _(t._id).unwrap(), h.success(`Patient ${t.uhid} archived.`));
      } catch (d) {
        h.error(I(d, "Unable to archive patient."));
      }
  }
  return e.jsxs("div", {
    children: [
      e.jsx(re, {
        eyebrow: "Patient services",
        title: "Patients",
        description: "Search and manage centralized hospital patient records.",
        actions:
          O &&
          e.jsxs("button", {
            className: "btn btn-primary d-inline-flex align-items-center gap-2",
            onClick: () => j((t) => !t),
            children: [
              e.jsx(ee, {}),
              " ",
              k ? "Close form" : "Register patient",
            ],
          }),
      }),
      k &&
        e.jsxs("section", {
          className: "content-card patient-registration-card mb-4",
          children: [
            e.jsx("h2", { children: "New patient registration" }),
            e.jsx("p", {
              className: "text-muted",
              children:
                "A unique UHID is assigned automatically when the record is saved.",
            }),
            e.jsx(le, {
              departments: q,
              onSubmit: J,
              onCancel: () => j(!1),
              submitting: M,
            }),
          ],
        }),
      e.jsxs("section", {
        className: "content-card",
        children: [
          e.jsxs("div", {
            className: "patient-list-toolbar",
            children: [
              e.jsxs("div", {
                className: "patient-search",
                children: [
                  e.jsx(te, { "aria-hidden": "true" }),
                  e.jsx("input", {
                    className: "form-control",
                    "aria-label": "Search patients",
                    placeholder: "Search UHID, name, phone or email",
                    value: l,
                    onChange: (t) => c(t.target.value),
                  }),
                ],
              }),
              e.jsxs("span", {
                className: "small text-muted",
                children: [(s == null ? void 0 : s.total) ?? "—", " records"],
              }),
            ],
          }),
          e.jsxs("div", {
            className: "patient-filter-grid",
            children: [
              e.jsxs("label", {
                children: [
                  e.jsx("span", { children: "Sex at birth" }),
                  e.jsxs("select", {
                    className: "form-select",
                    value: y,
                    onChange: (t) => {
                      (S(t.target.value), i(1));
                    },
                    children: [
                      e.jsx("option", { value: "", children: "All" }),
                      e.jsx("option", { value: "female", children: "Female" }),
                      e.jsx("option", { value: "male", children: "Male" }),
                      e.jsx("option", {
                        value: "intersex",
                        children: "Intersex",
                      }),
                      e.jsx("option", {
                        value: "unknown",
                        children: "Unknown",
                      }),
                    ],
                  }),
                ],
              }),
              e.jsxs("label", {
                children: [
                  e.jsx("span", { children: "Blood group" }),
                  e.jsxs("select", {
                    className: "form-select",
                    value: P,
                    onChange: (t) => {
                      (w(t.target.value), i(1));
                    },
                    children: [
                      e.jsx("option", { value: "", children: "All" }),
                      [
                        "unknown",
                        "A+",
                        "A-",
                        "B+",
                        "B-",
                        "AB+",
                        "AB-",
                        "O+",
                        "O-",
                      ].map((t) =>
                        e.jsx(
                          "option",
                          {
                            value: t,
                            children: t === "unknown" ? "Unknown" : t,
                          },
                          t,
                        ),
                      ),
                    ],
                  }),
                ],
              }),
              e.jsxs("label", {
                children: [
                  e.jsx("span", { children: "Registered from" }),
                  e.jsx("input", {
                    className: "form-control",
                    type: "date",
                    value: m,
                    max: x || void 0,
                    onChange: (t) => {
                      (C(t.target.value), i(1));
                    },
                  }),
                ],
              }),
              e.jsxs("label", {
                children: [
                  e.jsx("span", { children: "Registered to" }),
                  e.jsx("input", {
                    className: "form-control",
                    type: "date",
                    value: x,
                    min: m || void 0,
                    onChange: (t) => {
                      (A(t.target.value), i(1));
                    },
                  }),
                ],
              }),
              e.jsx("button", {
                className: "btn btn-link align-self-end text-decoration-none",
                type: "button",
                onClick: z,
                children: "Clear filters",
              }),
            ],
          }),
          g
            ? e.jsx(se, {
                title:
                  g.status === 403
                    ? "Patient access not granted"
                    : "Unable to load patients",
                message:
                  g.status === 403
                    ? "Ask your administrator for patient read access."
                    : "Check your connection and try again.",
                onRetry: L,
              })
            : H
              ? e.jsx(ae, { label: "Loading patient records..." })
              : F.length === 0
                ? e.jsx(ne, {
                    title: "No patients found",
                    message: N
                      ? "Try another search or clear the filters."
                      : "Register a patient to get started.",
                  })
                : e.jsxs(e.Fragment, {
                    children: [
                      e.jsx("div", {
                        className: "table-responsive",
                        children: e.jsxs("table", {
                          className: "table patient-table align-middle",
                          children: [
                            e.jsx("thead", {
                              children: e.jsxs("tr", {
                                children: [
                                  e.jsx("th", { children: "Patient" }),
                                  e.jsx("th", { children: "UHID" }),
                                  e.jsx("th", { children: "Date of birth" }),
                                  e.jsx("th", { children: "Contact" }),
                                  e.jsx("th", { children: "Registered" }),
                                  e.jsx("th", {}),
                                ],
                              }),
                            }),
                            e.jsx("tbody", {
                              children: F.map((t) =>
                                e.jsxs(
                                  "tr",
                                  {
                                    children: [
                                      e.jsx("td", {
                                        children: e.jsxs(T, {
                                          className: "patient-name-link",
                                          to: `/patients/${t._id}`,
                                          children: [
                                            e.jsx("span", {
                                              className: "patient-avatar",
                                              children: e.jsx(ie, {}),
                                            }),
                                            e.jsxs("span", {
                                              children: [
                                                e.jsxs("strong", {
                                                  children: [
                                                    t.firstName,
                                                    " ",
                                                    t.lastName,
                                                  ],
                                                }),
                                                t.preferredName &&
                                                  e.jsxs("small", {
                                                    children: [
                                                      "Preferred: ",
                                                      t.preferredName,
                                                    ],
                                                  }),
                                              ],
                                            }),
                                          ],
                                        }),
                                      }),
                                      e.jsx("td", {
                                        children: e.jsx("span", {
                                          className: "uhid-chip",
                                          children: t.uhid,
                                        }),
                                      }),
                                      e.jsx("td", {
                                        children: G(t.dateOfBirth),
                                      }),
                                      e.jsx("td", {
                                        children: t.phone || t.email || "—",
                                      }),
                                      e.jsx("td", { children: G(t.createdAt) }),
                                      e.jsx("td", {
                                        className: "text-end",
                                        children: e.jsxs("div", {
                                          className: "d-inline-flex gap-2",
                                          children: [
                                            e.jsx(T, {
                                              className:
                                                "btn btn-sm btn-outline-primary",
                                              to: `/patients/${t._id}`,
                                              children: "View",
                                            }),
                                            Q &&
                                              e.jsx("button", {
                                                className:
                                                  "btn btn-sm btn-outline-danger",
                                                onClick: () => K(t),
                                                children: "Archive",
                                              }),
                                          ],
                                        }),
                                      }),
                                    ],
                                  },
                                  t._id,
                                ),
                              ),
                            }),
                          ],
                        }),
                      }),
                      e.jsxs("div", {
                        className: "pagination-row",
                        children: [
                          e.jsx("span", {
                            className: "text-muted small",
                            children: p
                              ? "Updating..."
                              : `${(s == null ? void 0 : s.total) || 0} patient records`,
                          }),
                          e.jsxs("div", {
                            className: "d-flex gap-2 align-items-center",
                            children: [
                              e.jsx("button", {
                                className: "btn btn-sm btn-outline-secondary",
                                disabled: n <= 1 || p,
                                onClick: () => i((t) => t - 1),
                                children: "Previous",
                              }),
                              e.jsxs("span", {
                                className: "small",
                                children: [
                                  "Page ",
                                  (s == null ? void 0 : s.page) || n,
                                  " of ",
                                  Math.max(
                                    (s == null ? void 0 : s.totalPages) || 1,
                                    1,
                                  ),
                                ],
                              }),
                              e.jsx("button", {
                                className: "btn btn-sm btn-outline-secondary",
                                disabled:
                                  n >=
                                    ((s == null ? void 0 : s.totalPages) ||
                                      1) || p,
                                onClick: () => i((t) => t + 1),
                                children: "Next",
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
        ],
      }),
    ],
  });
}
export { ue as default };
