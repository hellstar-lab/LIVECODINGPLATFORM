// yeh hooks.ts hai — yahan typed hooks banate hain taaki har jagah types likhne na padein
// typed hooks matlab useSelector aur useDispatch jo automatically TypeScript types jaante hain

import { useDispatch, useSelector } from "react-redux"; // original Redux hooks import kiye
import type { TypedUseSelectorHook } from "react-redux"; // TypedUseSelectorHook TypeScript ka type hai
import type { RootState, AppDispatch } from "./store"; // humara apna store aur dispatch type import kiya

// useAppDispatch — yeh normal useDispatch ki jagah use karenge
// iska faida yeh hai ki TypeScript ko pata rahega dispatch ka exact type kya hai
export const useAppDispatch: () => AppDispatch = useDispatch;
// () => AppDispatch matlab yeh hook ek function return karta hai jiska type AppDispatch hai

// useAppSelector — yeh normal useSelector ki jagah use karenge
// iska faida yeh hai ki selector mein state ka type automatically pata rahega
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
// TypedUseSelectorHook<RootState> matlab — yeh RootState ke saath typed selector hai

// ab puri project mein useSelector aur useDispatch ki jagah
// useAppSelector aur useAppDispatch use karenge — types automatically aayenge
