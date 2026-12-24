fn main() {
    #[cfg(feature = "receiver-test")]
    {
        println!("cargo:rerun-if-changed=../companion");
        cc::Build::new()
            .include("../companion/vendor")
            .file("../companion/vendor/monocypher.c")
            .file("../companion/test.c")
            .compile("test_receiver");
    }
    tauri_build::build()
}
