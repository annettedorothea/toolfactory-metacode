/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_TODO_FE_DEV_EXECUTE?: string;
    readonly VITE_METACODE_SIMULATION?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
