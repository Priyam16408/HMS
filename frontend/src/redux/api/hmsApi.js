import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const hmsApi = createApi({
  reducerPath: "hmsApi",
  baseQuery: fetchBaseQuery({
    baseUrl,
    credentials: "include"
  }),
  tagTypes: ["Health", "Auth", "Users", "Roles", "Dashboard", "Patients", "PatientVisits"],
  endpoints: (builder) => ({
    getHealth: builder.query({
      query: () => "/api/health",
      providesTags: ["Health"]
    }),
    getDashboardOverview: builder.query({
      query: () => "/api/dashboard/overview",
      providesTags: ["Dashboard"]
    }),
    getPatients: builder.query({
      query: (params) => ({ url: "/api/patients", params }),
      providesTags: (result) => [
        "Patients",
        ...(result?.data || []).map((patient) => ({ type: "Patients", id: patient._id }))
      ]
    }),
    getPatient: builder.query({
      query: (patientId) => `/api/patients/${patientId}`,
      providesTags: (_result, _error, patientId) => [{ type: "Patients", id: patientId }]
    }),
    getPatientVisits: builder.query({
      query: ({ patientId, ...params }) => ({ url: `/api/patients/${patientId}/visits`, params }),
      providesTags: (_result, _error, arg) => [{ type: "PatientVisits", id: arg.patientId }]
    }),
    createPatient: builder.mutation({
      query: (body) => ({ url: "/api/patients", method: "POST", body }),
      invalidatesTags: ["Patients", "Dashboard"]
    }),
    updatePatient: builder.mutation({
      query: ({ patientId, ...body }) => ({ url: `/api/patients/${patientId}`, method: "PATCH", body }),
      invalidatesTags: (_result, _error, arg) => [
        "Patients",
        { type: "Patients", id: arg.patientId }
      ]
    }),
    deletePatient: builder.mutation({
      query: (patientId) => ({ url: `/api/patients/${patientId}`, method: "DELETE" }),
      invalidatesTags: ["Patients", "Dashboard"]
    }),
    getPatientDocuments: builder.query({
      query: (patientId) => `/api/patients/${patientId}/documents`,
      providesTags: (_result, _error, patientId) => [{ type: "Patients", id: `${patientId}-documents` }]
    }),
    uploadPatientDocument: builder.mutation({
      query: ({ patientId, formData }) => ({
        url: `/api/patients/${patientId}/documents`,
        method: "POST",
        body: formData
      }),
      invalidatesTags: (_result, _error, arg) => [{ type: "Patients", id: `${arg.patientId}-documents` }]
    }),
    deletePatientDocument: builder.mutation({
      query: ({ patientId, documentId }) => ({
        url: `/api/patients/${patientId}/documents/${documentId}`,
        method: "DELETE"
      }),
      invalidatesTags: (_result, _error, arg) => [{ type: "Patients", id: `${arg.patientId}-documents` }]
    }),
    getMe: builder.query({
      query: () => "/api/auth/me",
      providesTags: ["Auth"]
    }),
    login: builder.mutation({
      query: (credentials) => ({
        url: "/api/auth/login",
        method: "POST",
        body: credentials
      }),
      invalidatesTags: ["Auth"]
    }),
    logout: builder.mutation({
      query: () => ({ url: "/api/auth/logout", method: "POST" }),
      invalidatesTags: ["Auth"]
    }),
    forgotPassword: builder.mutation({
      query: (body) => ({ url: "/api/auth/forgot-password", method: "POST", body })
    }),
    resetPassword: builder.mutation({
      query: (body) => ({ url: "/api/auth/reset-password", method: "POST", body })
    }),
    getUsers: builder.query({
      query: (params) => ({ url: "/api/users", params }),
      providesTags: ["Users"]
    }),
    getRoles: builder.query({
      query: () => "/api/roles",
      providesTags: ["Roles"]
    }),
    getPermissions: builder.query({
      query: () => "/api/roles/permissions"
    }),
    getDepartments: builder.query({
      query: () => "/api/roles/departments"
    }),
    createUser: builder.mutation({
      query: (body) => ({ url: "/api/users", method: "POST", body }),
      invalidatesTags: ["Users"]
    }),
    deactivateUser: builder.mutation({
      query: (userId) => ({ url: `/api/users/${userId}`, method: "DELETE" }),
      invalidatesTags: ["Users"]
    }),
    createRole: builder.mutation({
      query: (body) => ({ url: "/api/roles", method: "POST", body }),
      invalidatesTags: ["Roles"]
    }),
    updateRole: builder.mutation({
      query: ({ roleId, ...body }) => ({ url: `/api/roles/${roleId}`, method: "PATCH", body }),
      invalidatesTags: ["Roles"]
    })
  })
});

export const {
  useGetHealthQuery,
  useGetDashboardOverviewQuery,
  useGetPatientsQuery,
  useGetPatientQuery,
  useGetPatientVisitsQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
  useGetPatientDocumentsQuery,
  useUploadPatientDocumentMutation,
  useDeletePatientDocumentMutation,
  useGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetUsersQuery,
  useGetRolesQuery,
  useGetPermissionsQuery,
  useGetDepartmentsQuery,
  useCreateUserMutation,
  useDeactivateUserMutation,
  useCreateRoleMutation,
  useUpdateRoleMutation
} = hmsApi;
