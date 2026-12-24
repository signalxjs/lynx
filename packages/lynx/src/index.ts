/// <reference types="@sigx/lynx-runtime" />
// Side-effect import: registers lynxMount as the default mount, installs
// the platform model processor, augments PlatformTypes with ShadowElement,
// and adds the global JSX intrinsic element types for <view>, <text>, etc.
import '@sigx/lynx-runtime';

// Side-effect import: installs `fetch`/`Headers`/`FormData`/`Response`
// (and a TextDecoder shim) on `globalThis`. Older Lynx BG runtimes shipped no
// fetch at all; Lynx 0.5.0+ ships its own (non-WHATWG) one as a factory
// parameter. Either way the install patches `globalThis.fetch` so that and the
// re-export below bind to the sigx implementation — but a BARE `fetch(...)`
// still resolves to the factory parameter, so app code should import `fetch`
// (below) or call `globalThis.fetch(...)`, never a bare `fetch()`. The CLI
// default-wires the native Http module via the umbrella's dependency entry.
import '@sigx/lynx-http';

// Re-export the networking surface so app code binds to the sigx fetch with a
// plain `import { fetch } from '@sigx/lynx'`. This is REQUIRED on the Lynx BG
// runtime: the bundle is wrapped in one `tt.define(…, function(…, fetch, …))`
// factory, so a *bare* `fetch` identifier resolves to the engine's factory
// parameter (a non-WHATWG fetch whose `Response` has no `.headers`), NOT the
// `globalThis.fetch` the side-effect above patches. Importing binds `fetch`
// (and friends) to the sigx implementation, which is the only reliable way to
// get a spec `Response` on-device. See signalxjs/lynx#373, #378.
export { fetch, FormData, Headers, Response, TextDecoder, isHttpAvailable } from '@sigx/lynx-http';
export type {
    RequestInitLike,
    BodyInitLike,
    AbortSignalLike,
    HeadersInitLike,
    BlobLike,
    FileHandleLike,
    FormDataEntryValueLike,
} from '@sigx/lynx-http';

// Re-export the public surface so users only need a single import:
//
//     import { component, signal, defineApp, type Define } from '@sigx/lynx';
//
// Mirrors the layering of `sigx` (web meta) and `@sigx/terminal` (terminal meta).
export * from '@sigx/reactivity';
// By name, not `export *`: core also exports what compilers of server builds call
// (`jsxTemplate` & co.), which has no use here and could not be removed again
// before a major. A new core export that lynx apps need is added to this list.
export {
    Comment, Defer, Fragment, SigxError, SigxErrorCode, SubscriptionHandler,
    SupersededError, Text, Utils, __registerComponentPlugin, all,
    asyncSetupClientError, component, compound, createModel,
    createModelFromBinding, createTopic, createTopicGroup, defineApp,
    defineDirective, defineFactory, defineInjectable, defineProvide,
    errorScope, errorScopeOutsideSetupError, getComponentMeta,
    getCurrentInstance, guid, invalidateRestored, isComponent, isDirective,
    isLazyComponent, isModel, isPromise, jsx, jsxDEV, jsxs, lazy,
    mergeProps, mountTargetNotFoundError, noMountFunctionError, onCreated,
    onMounted, onUnmounted, onUpdated, peekRestored,
    provideInvalidInjectableError, provideOutsideSetupError,
    provideTypeHandlers, registerModelModifier, registerModelProcessor,
    renderTargetNotFoundError, requiredInjectableNotProvidedError, signal,
    toSubscriber, useAction, useAppContext, useData, useStream,
} from '@sigx/runtime-core';
export type {
    ActionOptions, AllState, AnyComponentFactory, App, AppConfig,
    AppContext, AppLifecycleHooks, AsyncAction, AsyncActionBase,
    AsyncErrored, AsyncFetcherContext, AsyncIdle, AsyncOptions,
    AsyncPending, AsyncReady, AsyncRefreshing, AsyncState, AsyncStateBase,
    AsyncStateName, CombinedOf, ComponentAttributeExtensions,
    ComponentAttributes, ComponentFactory, ComponentOptions,
    ComponentPlugin, ComponentRef, ComponentSetupContext,
    CreateTopicOptions, DeferProps, Define, DefineInjectableOptions,
    DefineRequiredInjectableOptions, DirectiveBinding, DirectiveDefinition,
    DirectiveDefinitionExtensions, EmitFn, ErrorArmContext,
    ErrorScopeOptions, EventDefinition, Exposed, FactoryFunction, Falsy,
    Fetcher, InjectableFunction, JSXChild, JSXChildren, JSXElement, JSXText,
    KeyTuple, KeyValue, LazyComponentFactory, Lifetime, MatchArms,
    MergeSource, Model, ModelBinding, ModelBindingTuple,
    ModelModifierContext, ModelModifierDef, ModelModifierTiming,
    ModelModifiers, ModelProcessor, MountContext, MountFn, PlatformElement,
    PlatformTypes, Plugin, PluginInstallFn, PropsAccessor, PropsOf,
    PropsWithDefaults, Providable, Ref, RefOf, ResolvedDirective, RunResult,
    RunWithContextOptions, SetupContext, SetupFactoryContext, SetupFn,
    SlotContent, SlotsObject, SlotsOf, Subscription, TimingModelModifiers,
    ToggleModelModifiers, Topic, UnmountFn, VNode, ValueModelModifiers,
    ValuePresence, ViewFn,
} from '@sigx/runtime-core';
export * from '@sigx/lynx-runtime';

// Logging — re-export just the leveled/namespaced logger from @sigx/lynx-core
// so app code uses the blessed `@sigx/lynx` import. The low-level bridge
// (`getModule`/`callAsync`/…) stays internal to `@sigx/lynx-core` on purpose.
export {
    createLogger,
    setLogLevel,
    getLogLevel,
    enableNamespace,
    disableNamespace,
    addTransport,
    clearTransports,
    consoleTransport,
} from '@sigx/lynx-core';
export type { Logger, LogLevelName, LogRecord, LogTransport } from '@sigx/lynx-core';

// Platform checks + select() and device info, from @sigx/lynx-core. The
// low-level bridge (getModule/callAsync/…) stays internal to core; these are
// the blessed app-facing surface.
export { Platform, DeviceInfo } from '@sigx/lynx-core';
export type { PlatformOS, PlatformSelectSpec, DeviceInfoResult } from '@sigx/lynx-core';

// Back interceptors (#1290) — close what is on top before a back press
// navigates. An overlay (or an unsaved-changes guard) registers one; the
// hardware-back wiring in @sigx/lynx-navigation offers every press to them
// first, newest first.
export { addBackInterceptor } from '@sigx/lynx-core';
export type { BackInterceptor } from '@sigx/lynx-core';
// The dispatcher and its reactive "anything registered?" read are for the
// surfaces that OWN a back gesture: the hardware-back wiring, and the iOS
// edge-swipe strips of the navigator and the overlay outlet (#1312).
export { dispatchBackInterceptors, hasBackInterceptors } from '@sigx/lynx-core';

// Screen activity (#1308): whether the screen a component belongs to is the
// one on top. Navigators provide it per screen; an overlay outlet hides a
// covered screen's layers with it.
export { useScreenActive, provideScreenActive } from './screen-active.js';
export type { ScreenActive } from './screen-active.js';

// OS font scale (#766/#770) — ambient device state like Platform/DeviceInfo.
// The engine scales ordinary text automatically; these reads are for adapting
// AROUND larger text (layout swaps, custom-drawn text, icon sizing).
export { useFontScale, useFontScaleMT, readGlobalFontScale } from '@sigx/lynx-core';

// Live screen metrics + orientation (#856). `useScreen()` is the reactive
// viewport size — it follows rotation, split-screen and foldable unfold, where
// `Platform.pixelWidth` is a load-time device snapshot. `useScreenMT()` is the
// main-thread read for worklet bodies. `Orientation` is the runtime lock.
export {
    useScreen,
    useScreenMT,
    useOrientation,
    readGlobalScreen,
    Orientation,
} from '@sigx/lynx-core';
export type {
    ScreenMetrics,
    ScreenOrientation,
    CoarseOrientation,
    OrientationLock,
} from '@sigx/lynx-core';
export { useOrientationLock } from './orientation-lock.js';

// Window size classes (#1013) — the layout-decision reads derived from
// `useScreen()`. Unlike `useScreen()` these only fire when a threshold is
// crossed, so branching on them doesn't re-render through a resize drag.
export {
    Breakpoint,
    widthClassOf,
    heightClassOf,
    useWidthClass,
    useHeightClass,
    useWidthAtLeast,
    useHeightAtLeast,
    useWidthClassMT,
    useHeightClassMT,
} from '@sigx/lynx-core';
export type { WidthClass, HeightClass } from '@sigx/lynx-core';

// Active build variant (#530) — `variant`/`isVariant()`/`isBaseBuild()` report
// which `--variant` build this is (or '' for base), for env badges / branching.
export { variant, isVariant, isBaseBuild } from '@sigx/lynx-core';
// App env (#1244) — typed `env` from `signalx.config.ts`, per variant.
export { env } from '@sigx/lynx-core';

// Internal-use re-export, needed by the HMR loader. The loader injects an
// import of `__setCurrentInstanceForHMR` alongside `__registerComponentPlugin`
// so the HMR runtime can push the current ctx onto the renderer's instance
// stack before re-running a screen's setup function. Without this, hooks
// like `useNav()` that resolve through provide/inject throw during the HMR
// re-execution because the active instance is `null`.
export { setCurrentInstance as __setCurrentInstanceForHMR } from '@sigx/runtime-core/internals';
