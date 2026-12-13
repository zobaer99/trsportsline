<?php

namespace App\Services;

use App\Models\StoreSetting;

/** Which ways a buyer in a given country can pay. The checkout shows exactly this list. */
class PaymentMethods
{
    /** @return array<int, array{name: string, account: ?string, needs_reference: bool}> */
    public function for(string $country, bool $requiresAdvance = false): array
    {
        $settings = StoreSetting::whereIn('key', ['cod_enabled', 'bkash_merchant_number', 'nagad_merchant_number', 'paypal_email', 'zelle_contact', 'bank_transfer_details'])->pluck('value', 'key');
        $method = fn (string $name, ?string $account = null, bool $reference = true) => ['name' => $name, 'account' => $account ?: null, 'needs_reference' => $reference];
        $methods = [];

        if ($country === 'BD') {
            // Cash on delivery cannot cover the advance that custom printing needs.
            if (!$requiresAdvance && ($settings['cod_enabled'] ?? '1') !== '0') $methods[] = $method('Cash on Delivery', null, false);
            $methods[] = $method('bKash', $settings['bkash_merchant_number'] ?? null);
            $methods[] = $method('Nagad', $settings['nagad_merchant_number'] ?? null);
        }
        if (!empty($settings['paypal_email'])) $methods[] = $method('PayPal', $settings['paypal_email']);
        if ($country === 'US' && !empty($settings['zelle_contact'])) $methods[] = $method('Zelle', $settings['zelle_contact']);
        if (!empty($settings['bank_transfer_details'])) $methods[] = $method('Bank transfer', $settings['bank_transfer_details']);
        // Needs no setup, so buyers abroad can always place an order and get a payment link from the team.
        if ($country !== 'BD') $methods[] = $method('Pay by invoice', null, false);

        return $methods;
    }
}
