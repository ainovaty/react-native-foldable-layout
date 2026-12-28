// swift-tools-version: 6.0
import Foundation
import PackageDescription

let iosDirectory = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("ios")
let swiftCoreExcludes = ["System", "TurboModule", "build"].filter {
    FileManager.default.fileExists(atPath: iosDirectory.appendingPathComponent($0).path)
}

let package = Package(
    name: "RNWindowLayout",
    platforms: [.iOS("15.1")],
    products: [.library(name: "RNWindowLayout", targets: ["RNWindowLayout"])],
    // The autolinker resolves these paths from its libs directory alias.
    dependencies: [
        .package(name: "ReactNative", path: "../../../../xcframeworks"),
        .package(name: "React-GeneratedCode", path: "../../../ios"),
    ],
    targets: [
        .target(
            // Use a name distinct from every header's basename so SwiftPM exports the entire include directory.
            name: "RNWLObjC",
            path: "ios/System",
            publicHeadersPath: "include",
            linkerSettings: [.linkedFramework("UIKit")]
        ),
        .target(
            name: "RNWLCore",
            dependencies: ["RNWLObjC"],
            path: "ios",
            exclude: swiftCoreExcludes,
            sources: ["WindowLayoutCore.swift"],
            swiftSettings: [.swiftLanguageMode(.v5)]
        ),
        .target(
            name: "RNWindowLayout",
            dependencies: [
                "RNWLCore",
                "RNWLObjC",
                .product(name: "ReactHeaders", package: "ReactNative"),
                .product(name: "ReactNativeHeaders", package: "ReactNative"),
                .product(name: "ReactNativeDependenciesHeaders", package: "ReactNative"),
                .product(name: "ReactAppHeaders", package: "React-GeneratedCode"),
            ],
            path: "ios/TurboModule",
            publicHeadersPath: "include",
            cxxSettings: [
                // Match the prebuilt framework's configuration-dependent C++ ABI.
                .define("DEBUG", .when(configuration: .debug)),
                .define("NDEBUG", .when(configuration: .release)),
            ]
        ),
    ],
    cxxLanguageStandard: .cxx20
)
