"use client";

import { createContext, useContext } from "react";

const SaveNowContext = createContext<() => Promise<boolean>>(() => Promise.resolve(false));

/** Provided by the editor shell; resolves true once every change is saved. */
export const EditorSaveNowProvider = SaveNowContext.Provider;

/** Save immediately (e.g. after uploading the photo) instead of waiting for the debounce. */
export function useEditorSaveNow(): () => Promise<boolean> {
  return useContext(SaveNowContext);
}
