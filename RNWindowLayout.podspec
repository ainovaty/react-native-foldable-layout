require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name = "RNWindowLayout"
  s.version = package["version"]
  s.summary = package["description"]
  s.license = package["license"]
  s.homepage = package["homepage"]
  s.authors = package["author"]
  s.platforms = { :ios => min_ios_version_supported }
  s.source = { :git => package["repository"]["url"].delete_prefix("git+"), :tag => "v#{s.version}" }
  s.source_files = "ios/**/*.{h,m,mm,swift}"
  # Keep C++ codegen headers out of the module imported by Swift.
  s.public_header_files = "ios/System/include/*.h"
  s.private_header_files = "ios/TurboModule/include/RNWindowLayout.h"
  s.swift_version = "5.10"
  s.frameworks = "UIKit"
  s.pod_target_xcconfig = { "DEFINES_MODULE" => "YES" }

  install_modules_dependencies(s)
end
