#import "RNWLSystem.h"
#import "RNWLWindowLayoutCore.h"

@implementation RNWLWindowLayoutOwner
@end

// iOS 27.1 SDK: hinge, reserved regions and vertical bar edge. A build can force this to 0.
#ifndef RNWL_HAS_WINDOW_SDK
#if __has_include(<UIKit/UIHinge.h>) && __has_include(<UIKit/UIHingeInteraction.h>) && \
    __has_include(<UIKit/UIViewReservedRegion.h>) && __has_include(<UIKit/UIVerticalBarEdge.h>)
#define RNWL_HAS_WINDOW_SDK 1
#else
#define RNWL_HAS_WINDOW_SDK 0
#endif
#endif

// iOS 26 SDK: layout regions for iPad window controls. A build can force this to 0.
#ifndef RNWL_HAS_REGION_SDK
#if __has_include(<UIKit/UIViewLayoutRegion.h>)
#define RNWL_HAS_REGION_SDK 1
#else
#define RNWL_HAS_REGION_SDK 0
#endif
#endif

@implementation RNWLSystem

+ (NSString *)verticalBarEdgeForTraitCollection:(UITraitCollection *)traitCollection
{
#if RNWL_HAS_WINDOW_SDK
  if (@available(iOS 27.1, *)) {
    switch (traitCollection.verticalBarEdge) {
      case UIVerticalBarEdgeLeading:
        return @"leading";
      case UIVerticalBarEdgeTrailing:
        return @"trailing";
      case UIVerticalBarEdgeUnspecified:
        return nil;
    }
  }
#else
  (void)traitCollection;
#endif
  return nil;
}

+ (NSArray<UITrait> *)traitsAffectingVerticalBarEdge
{
#if RNWL_HAS_WINDOW_SDK
  if (@available(iOS 27.1, *)) {
    return UITraitCollection.systemTraitsAffectingVerticalBarEdge;
  }
#endif
  return @[];
}

#if RNWL_HAS_WINDOW_SDK
+ (NSArray<NSDictionary<NSString *, NSNumber *> *> *)regionsOfKind:(UIViewReservedRegionKind *)kind
                                                           inView:(UIView *)view
                                                          options:(UIViewReservedRegionQueryOptions)options API_AVAILABLE(ios(27.1))
{
  NSMutableArray *rects = [NSMutableArray array];
  for (UIViewReservedRegion *region in [view reservedRegionsOfKind:kind options:options]) {
    CGRect frame = region.frame;
    [rects addObject:@{
      @"x" : @(frame.origin.x),
      @"y" : @(frame.origin.y),
      @"width" : @(frame.size.width),
      @"height" : @(frame.size.height),
      @"active" : @(region.active),
    }];
  }
  return rects;
}
#endif

+ (NSArray<NSDictionary<NSString *, NSNumber *> *> *)divisionRegionsInView:(UIView *)view
{
#if RNWL_HAS_WINDOW_SDK
  if (@available(iOS 27.1, *)) {
    return [self regionsOfKind:UIViewReservedRegionKind.divisionRegionKind
                        inView:view
                       options:UIViewReservedRegionQueryOptionsIncludeInactive];
  }
#else
  (void)view;
#endif
  return @[];
}

+ (NSArray<NSDictionary<NSString *, NSNumber *> *> *)occlusionRegionsInView:(UIView *)view
{
#if RNWL_HAS_WINDOW_SDK
  if (@available(iOS 27.1, *)) {
    return [self regionsOfKind:UIViewReservedRegionKind.occlusionRegionKind
                        inView:view
                       options:UIViewReservedRegionQueryOptionsNone];
  }
#else
  (void)view;
#endif
  return @[];
}

+ (NSNumber *)windowControlsBottomInView:(UIView *)view
{
#if RNWL_HAS_REGION_SDK
  if (@available(iOS 26.0, *)) {
    if (view.traitCollection.userInterfaceIdiom != UIUserInterfaceIdiomPad) {
      return nil;
    }
    // Vertical adaptation clears window controls by moving the top edge down.
    UIViewLayoutRegion *region = [UIViewLayoutRegion
        safeAreaLayoutRegionWithCornerAdaptation:UIViewLayoutRegionAdaptivityAxisVertical];
    CGFloat top = [view edgeInsetsForLayoutRegion:region].top;
    return top > view.safeAreaInsets.top ? @(top) : nil;
  }
#else
  (void)view;
#endif
  return nil;
}

+ (id)observeHingeInView:(UIView *)view handler:(void (^)(NSString *_Nullable, NSNumber *_Nullable))handler
{
#if RNWL_HAS_WINDOW_SDK
  if (@available(iOS 27.1, *)) {
    UIHingeInteraction *interaction =
        [[UIHingeInteraction alloc] initWithUpdateHandler:^(UIHingeInteraction *_, UIHingeInteractionUpdate *update) {
          UIHinge *hinge = update.hinge;
          if (hinge == nil) {
            handler(nil, nil);
            return;
          }
          NSString *status = nil;
          switch (hinge.status) {
            case UIHingeStatusClosed:
              status = @"closed";
              break;
            case UIHingeStatusPartiallyOpen:
              status = @"partiallyOpen";
              break;
            case UIHingeStatusFullyOpen:
              status = @"fullyOpen";
              break;
            case UIHingeStatusUnknown:
              break;
          }
          handler(status, @(hinge.angle * 180.0 / M_PI));
        }];
    [view addInteraction:interaction];
    return interaction;
  }
#else
  (void)view;
  (void)handler;
#endif
  return nil;
}

+ (void)stopObservingHinge:(id)token inView:(UIView *)view
{
#if RNWL_HAS_WINDOW_SDK
  if (@available(iOS 27.1, *)) {
    if ([token isKindOfClass:UIHingeInteraction.class]) {
      [view removeInteraction:token];
    }
  }
#else
  (void)token;
  (void)view;
#endif
}

@end
