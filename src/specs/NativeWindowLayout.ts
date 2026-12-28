import type { CodegenTypes, TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

// Codegen reads this folder (`codegenConfig.jsSrcsDir`): keep only module specs here, and keep
// the default export a bare `TurboModuleRegistry.get` call, which the parser requires.

/** A rectangle in window coordinates (points on iOS, dp on Android). */
export interface NativeRect {
  /** Distance from the left edge of the window. */
  x: number;
  /** Distance from the top edge of the window. */
  y: number;
  /** Horizontal size. */
  width: number;
  /** Vertical size. */
  height: number;
}

/** A fold or hinge reported by the system. */
export interface NativeFold {
  /** The fold in window coordinates. */
  bounds: NativeRect;
  /** `vertical` or `horizontal`. */
  orientation: string;
  /** `flat` or `halfOpened`. */
  state: string;
  /** Whether the fold divides the window into separate layout areas. */
  separating: boolean;
}

/** The latest window layout from the native module. */
export interface NativeWindowSnapshot {
  /** Window width in points on iOS or dp on Android. */
  width: number;
  /** Window height in points on iOS or dp on Android. */
  height: number;
  /** Reported folds in the window. */
  folds: NativeFold[];
  /** Areas where the system can cover content. */
  occlusions: NativeRect[];
  /** `closed`, `partiallyOpen` or `fullyOpen`, or `null` when unavailable. */
  hinge: string | null;
  /** Degrees (0 closed, 180 flat), or `null` when unavailable. */
  hingeAngle: number | null;
  /** `leading` or `trailing`, or `null` when the system has no preferred edge. */
  verticalBarEdge: string | null;
  /**
   * Bottom of the iPadOS window controls in points from the top of the window. `null` means the
   * system reports no window controls below the safe area, including on non-iPad devices, in full
   * screen, or with iPadOS or an SDK older than 26.
   */
  windowControlsBottom: number | null;
}

/** Native window layout methods and events. */
export interface Spec extends TurboModule {
  /** Reads synchronously. On iOS the first read may wait for the main thread. Later reads use the cache. */
  getSnapshot(): NativeWindowSnapshot;
  /** Emits the new snapshot when native layout values change. */
  readonly onChange: CodegenTypes.EventEmitter<NativeWindowSnapshot>;
}

/** The native module, or `null` when unavailable. */
export default TurboModuleRegistry.get<Spec>("RNWindowLayout");
