/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_TODO_FE_DEV_EXECUTE?: string;
    readonly VITE_METACODE_SIMULATION?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

declare module '*.vue' {
    import type { DefineComponent } from 'vue';
    const component: DefineComponent<object, object, unknown>;
    export default component;
}
