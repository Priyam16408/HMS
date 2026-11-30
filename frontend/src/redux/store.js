import { configureStore } from "@reduxjs/toolkit";
import appReducer from "./slices/appSlice";
import { hmsApi } from "./api/hmsApi";

export const store = configureStore({
  reducer: {
    app: appReducer,
    [hmsApi.reducerPath]: hmsApi.reducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(hmsApi.middleware)
});
