import { civitaiProvider } from "./civitai";
import { huggingfaceProvider } from "./huggingface";
import type { Provider } from "./types";

export const providers: Provider[] = [civitaiProvider, huggingfaceProvider];

export type { Provider };
