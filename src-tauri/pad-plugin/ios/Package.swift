// swift-tools-version:5.7
import PackageDescription
let package = Package(name: "tauri-plugin-pad",platforms:[.iOS(.v16)],
 products:[.library(name:"tauri-plugin-pad",type:.static,targets:["tauri-plugin-pad"])],
 dependencies:[.package(name:"Tauri",path:"../.tauri/tauri-api")],
 targets:[.target(name:"tauri-plugin-pad",dependencies:[.byName(name:"Tauri")],path:"Sources")])