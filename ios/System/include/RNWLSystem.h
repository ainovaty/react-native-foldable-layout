#import <UIKit/UIKit.h>

NS_ASSUME_NONNULL_BEGIN

/// Wraps newer UIKit APIs in Objective-C so `__has_include` can check SDK headers at build time.
/// `@available` checks the running OS. Each API answers nothing (nil or empty) when its SDK or
/// OS support is missing.
@interface RNWLSystem : NSObject

/// Returns `leading` or `trailing`, or nil if the edge is unspecified or unavailable.
+ (nullable NSString *)verticalBarEdgeForTraitCollection:(UITraitCollection *)traitCollection;

/// Returns trait classes to watch for vertical bar edge changes, or an empty array if unavailable.
+ (NSArray<UITrait> *)traitsAffectingVerticalBarEdge API_AVAILABLE(ios(17.0));

/// Returns active and inactive division regions, or an empty array if none are reported.
/// Keys are `x`, `y`, `width`, `height` in view coordinates (points) and `active` (BOOL).
+ (NSArray<NSDictionary<NSString *, NSNumber *> *> *)divisionRegionsInView:(UIView *)view;

/// Returns active occlusions such as the camera and status bar, or an empty array if none.
/// Keys are `x`, `y`, `width`, `height` in view coordinates (points) and `active` (BOOL).
+ (NSArray<NSDictionary<NSString *, NSNumber *> *> *)occlusionRegionsInView:(UIView *)view;

/// Returns the bottom of the iPad window controls, in points from the top of the window.
/// Returns nil on other devices, when the safe area clears the controls or when the API is absent.
+ (nullable NSNumber *)windowControlsBottomInView:(UIView *)view;

/// Adds a hinge interaction to `view` and returns a token for removal, or nil if unsupported.
/// The handler receives `closed`, `partiallyOpen`, `fullyOpen` or nil for unknown status.
/// The angle is in degrees. Both values are nil when there is no hinge.
+ (nullable id)observeHingeInView:(UIView *)view
                          handler:(void (^)(NSString *_Nullable status, NSNumber *_Nullable angle))handler;

/// Removes the hinge interaction with the returned token and the same view used to start it.
+ (void)stopObservingHinge:(id)token inView:(UIView *)view;

@end

NS_ASSUME_NONNULL_END
