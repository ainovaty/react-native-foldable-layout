/** A rectangle in window coordinates (points on iOS, dp on Android). */
export interface Rect {
  /** Distance from the left edge of the window. */
  readonly x: number;
  /** Distance from the top edge of the window. */
  readonly y: number;
  /** Horizontal size. */
  readonly width: number;
  /** Vertical size. */
  readonly height: number;
}

/** A fold or hinge that crosses the window. */
export interface FoldFeature {
  /** The fold in window coordinates. A line has zero width or height. */
  readonly bounds: Rect;
  /** The direction the fold runs. */
  readonly orientation: "vertical" | "horizontal";
  /** Whether the fold is flat or half open. */
  readonly state: "flat" | "halfOpened";
  /** Whether the fold divides the window into separate layout areas. */
  readonly separating: boolean;
}

/**
 * The reported hinge posture.
 * - `closed`: The device is folded shut.
 * - `partiallyOpen`: The hinge is between closed and fully open.
 * - `fullyOpen`: The device is open flat.
 */
export type HingeState = "closed" | "partiallyOpen" | "fullyOpen";

/** The leading or trailing edge where iOS places vertical system bars (iOS 27.1+). */
export type VerticalBarEdge = "leading" | "trailing";

/** The current window size, folds and system regions. */
export interface WindowLayoutSnapshot {
  /** Window width in points on iOS or dp on Android. */
  readonly width: number;
  /** Window height in points on iOS or dp on Android. */
  readonly height: number;
  /** Reported folds in the window. Empty when the system reports none. */
  readonly folds: readonly FoldFeature[];
  /** Areas where the system can cover content. Rectangles can overlap. */
  readonly occlusions: readonly Rect[];
  /** Hinge posture, or `null` when unavailable. */
  readonly hinge: HingeState | null;
  /**
   * Hinge angle in degrees (0 closed, 180 flat), or `null` when unavailable.
   * Some Android devices report only coarse steps such as 0, 90 and 180.
   */
  readonly hingeAngle: number | null;
  /** Edge for vertical system bars, or `null` when unavailable. */
  readonly verticalBarEdge: VerticalBarEdge | null;
  /**
   * Bottom of the iPadOS window controls in points from the top of the window. `null` means the
   * system reports no window controls below the safe area, including on non-iPad devices, in full
   * screen, or with iPadOS or an SDK older than 26.
   */
  readonly windowControlsBottom: number | null;
}
