#import "RNWindowLayout.h"
#import "RNWLWindowLayoutCore.h"
#import <React/RCTUtils.h>

// Swift implements this class. SwiftPM's generated Swift header is unavailable to
// Objective-C++, and the protocol lets the Swift compiler check the bridge signatures.
@interface RNWLWindowLayoutCore : NSObject <RNWLWindowLayoutCoreProtocol>
@end

@implementation RNWindowLayout {
  RNWLWindowLayoutOwner *_owner;
  BOOL _invalidated;
}

RCT_EXPORT_MODULE(RNWindowLayout)

// The core handles main-thread UIKit reads, so module setup can run on any thread.
+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (instancetype)init
{
  if (self = [super init]) {
    __weak RNWindowLayout *weakSelf = self;
    _owner = [RNWLWindowLayoutOwner new];
    [RNWLWindowLayoutCore.shared startWithOwner:_owner onChange:^(NSDictionary<NSString *, id> *snapshot) {
      RNWindowLayout *module = weakSelf;
      @synchronized (module) {
        if (module && !module->_invalidated && module->_eventEmitterCallback) {
          [module emitOnChange:snapshot];
        }
      }
    }];
  }
  return self;
}

// Codegen can install the callback while the main queue emits an update.
- (void)setEventEmitterCallback:(EventEmitterCallbackWrapper *)wrapper
{
  @synchronized (self) {
    if (!_invalidated) {
      [super setEventEmitterCallback:wrapper];
    }
  }
}

- (void)invalidate
{
  @synchronized (self) {
    // Suppress updates immediately because the core stops on the main queue later.
    _invalidated = YES;
    _eventEmitterCallback = {};
  }
  [RNWLWindowLayoutCore.shared stopWithOwner:_owner];
}

- (NSDictionary *)getSnapshot
{
  id<RNWLWindowLayoutCoreProtocol> core = RNWLWindowLayoutCore.shared;
  __block NSDictionary *snapshot = [core cachedSnapshot];
  if (snapshot == nil) {
    // Only a cache miss requires a synchronous UIKit read on the main queue.
    RCTUnsafeExecuteOnMainQueueSync(^{
      snapshot = [core firstSnapshot];
    });
  }
  return snapshot;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeWindowLayoutSpecJSI>(params);
}

@end
