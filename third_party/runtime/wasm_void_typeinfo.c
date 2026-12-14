/* Itanium C++ ABI type information for void in the browser libc++abi. */
extern const void *const fundamental_type_vtable[]
    __asm__("_ZTVN10__cxxabiv123__fundamental_type_infoE");

static const char void_type_name[] = "v";
__attribute__((weak)) const void *const _ZTIv[] = {
    fundamental_type_vtable + 2,
    void_type_name,
};
