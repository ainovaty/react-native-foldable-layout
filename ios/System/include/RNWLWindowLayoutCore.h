#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Identifies a TurboModule across queued start and stop calls.
NS_SWIFT_SENDABLE
NS_SWIFT_NAME(WindowLayoutOwner)
__attribute__((objc_subclassing_restricted))
@interface RNWLWindowLayoutOwner : NSObject
@end

NS_SWIFT_SENDABLE
NS_SWIFT_NAME(WindowLayoutCoreProtocol)
@protocol RNWLWindowLayoutCoreProtocol <NSObject>

@property (class, nonatomic, readonly) id<RNWLWindowLayoutCoreProtocol> shared NS_SWIFT_NONISOLATED;

- (void)startWithOwner:(RNWLWindowLayoutOwner *)owner
              onChange:(void (NS_SWIFT_SENDABLE ^)(NSDictionary<NSString *, id> *snapshot))onChange
    NS_SWIFT_NONISOLATED NS_SWIFT_NAME(start(owner:onChange:));
- (void)stopWithOwner:(RNWLWindowLayoutOwner *)owner NS_SWIFT_NONISOLATED NS_SWIFT_NAME(stop(owner:));
- (nullable NSDictionary<NSString *, id> *)cachedSnapshot NS_SWIFT_NONISOLATED;
- (NSDictionary<NSString *, id> *)firstSnapshot NS_SWIFT_UI_ACTOR;

@end

NS_ASSUME_NONNULL_END
