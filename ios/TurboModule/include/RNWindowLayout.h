#import <React/RCTInvalidating.h>

#if __has_include(<ReactCodegen/RNWindowLayoutSpec/RNWindowLayoutSpec.h>)
#import <ReactCodegen/RNWindowLayoutSpec/RNWindowLayoutSpec.h>
#else
#import <RNWindowLayoutSpec/RNWindowLayoutSpec.h>
#endif

@interface RNWindowLayout : NativeWindowLayoutSpecBase <NativeWindowLayoutSpec, RCTInvalidating>
@end
