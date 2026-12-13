<?php

namespace App\Support;

use Illuminate\Http\Request;

/** Bangladesh numbers stay as 01XXXXXXXXX (what older orders use); all others are +<country code><number>. */
class Phone
{
    public const RULE = 'regex:/^(01[3-9][0-9]{8}|\+1[2-9][0-9]{9}|\+(?!1|880)[1-9][0-9]{7,14})$/';

    public static function normalize(mixed $value): mixed
    {
        if (!is_string($value)) return $value;
        $phone = preg_replace('/[\s\-().]+/', '', $value);
        $phone = preg_replace('/^00/', '+', $phone);
        return preg_replace('/^\+?880(1[3-9][0-9]{8})$/', '0$1', $phone);
    }

    /** Clean a (possibly nested, e.g. "customer.phone") input before validating it. */
    public static function clean(Request $request, string $key = 'phone'): void
    {
        $input = $request->all();
        if (data_get($input, $key) === null) return;
        data_set($input, $key, self::normalize(data_get($input, $key)));
        $request->merge($input);
    }
}
