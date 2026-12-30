// 生产模式下在 Windows 隐藏额外控制台黑框
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    aura_studio_store_lib::run()
}
