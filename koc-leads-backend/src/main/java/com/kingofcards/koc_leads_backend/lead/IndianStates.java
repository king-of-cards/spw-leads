package com.kingofcards.koc_leads_backend.lead;

import java.util.Set;

/** Finds the state from the start of a pincode. Leads near a state border can be off by one state. */
final class IndianStates {

    private static final Set<String> UTTARAKHAND = Set.of("246", "248", "249", "263");
    private static final Set<String> BIHAR_IN_81_TO_83 = Set.of("811", "812", "813", "821", "823", "824");

    private IndianStates() {
    }

    /** Returns the state code used by the India map in React, such as "ka", or null. */
    static String of(String pincode) {
        if (!pincode.matches("[1-9]\\d{5}")) {
            return null;
        }
        String three = pincode.substring(0, 3);
        int two = Integer.parseInt(pincode.substring(0, 2));
        String special = switch (three) {
            case "403" -> "ga";
            case "744" -> "an";
            case "160" -> "ch";
            case "737" -> "sk";
            case "790", "791", "792" -> "ar";
            case "793", "794" -> "ml";
            case "795" -> "mn";
            case "796" -> "mz";
            case "797", "798" -> "nl";
            case "799" -> "tr";
            default -> UTTARAKHAND.contains(three) ? "ut" : null;
        };
        if (special != null) {
            return special;
        }
        return switch (two) {
            case 11 -> "dl";
            case 12, 13 -> "hr";
            case 14, 15, 16 -> "pb";
            case 17 -> "hp";
            case 18, 19 -> "jk";
            case 20, 21, 22, 23, 24, 25, 26, 27, 28 -> "up";
            case 30, 31, 32, 33, 34 -> "rj";
            case 36, 37, 38, 39 -> "gj";
            case 40, 41, 42, 43, 44 -> "mh";
            case 45, 46, 47, 48 -> "mp";
            case 49 -> "ct";
            case 50 -> "tg";
            case 51, 52, 53 -> "ap";
            case 56, 57, 58, 59 -> "ka";
            case 60, 61, 62, 63, 64, 65, 66 -> "tn";
            case 67, 68, 69 -> "kl";
            case 70, 71, 72, 73, 74 -> "wb";
            case 75, 76, 77 -> "or";
            case 78 -> "as";
            case 81, 82, 83 -> BIHAR_IN_81_TO_83.contains(three) ? "br" : "jh";
            case 80, 84, 85 -> "br";
            default -> null;
        };
    }
}