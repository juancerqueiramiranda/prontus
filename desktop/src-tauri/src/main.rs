// Sem isto o Windows abre um terminal junto com o programa.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    prontus_lib::run()
}
