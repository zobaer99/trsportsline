<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\DeliveryZone;
use App\Models\Product;
use App\Models\StoreSetting;
use Illuminate\Validation\ValidationException;

/** One place for cart prices, so the checkout preview and the saved order always agree. */
class OrderPricing
{
    public const ITEM_RULES = [
        'items' => ['required','array','min:1','max:30'],
        'items.*.product_slug' => ['required','string','exists:products,slug'],
        'items.*.kit' => ['nullable','in:home,away,third'],
        'items.*.size' => ['required','in:S,M,L,XL,XXL'],
        'items.*.edition' => ['required','in:Fan Edition,Player Edition'],
        'items.*.custom_name' => ['nullable','string','regex:/^[a-zA-Z ]{1,14}$/'],
        'items.*.custom_number' => ['nullable','digits_between:1,2'],
        'items.*.patches' => ['nullable','array','max:3'],
        'items.*.patches.*' => ['in:Champions League,Premier League,World Cup'],
        'items.*.quantity' => ['required','integer','min:1','max:20'],
    ];

    /** Pass $lock = true inside a transaction when the result will be saved as an order. */
    public function quote(array $items, ?string $zoneName, ?string $couponCode, bool $lock = false): array
    {
        $fees = StoreSetting::whereIn('key', ['customization_fee','edition_surcharge','patch_fee'])->pluck('value','key');
        $customizationFee = (int) ($fees['customization_fee'] ?? 3);
        $editionSurcharge = (int) ($fees['edition_surcharge'] ?? 5);
        $patchFee = (int) ($fees['patch_fee'] ?? 2);

        $lines = []; $subtotal = 0; $hasCustom = false; $requested = [];
        foreach (array_values($items) as $item) {
            $query = Product::where('slug', $item['product_slug'])->where('is_active', true);
            $product = ($lock ? $query->lockForUpdate() : $query)->first();
            if (!$product) $this->fail('items', 'A product in your bag is no longer available. Please remove it and try again.');

            // Stock is shared by every size and kit, so add up all lines of the same product.
            $requested[$product->id] = ($requested[$product->id] ?? 0) + $item['quantity'];
            if ($product->stock < $requested[$product->id]) $this->fail('items', $product->stock > 0 ? "Only {$product->stock} of {$product->name} left in stock." : "{$product->name} is out of stock.");

            if (!in_array($item['size'], data_get($product->variants, 'sizes', ['S','M','L','XL','XXL']), true)) $this->fail('items', "Size {$item['size']} is unavailable for {$product->name}.");

            $kit = $item['kit'] ?? 'home';
            if ($kit !== 'home' && !collect($product->kits)->contains('key', $kit)) $this->fail('items', "The {$kit} kit is unavailable for {$product->name}.");

            $patches = array_values(array_unique($item['patches'] ?? []));
            $custom = !empty($item['custom_name']) || !empty($item['custom_number']);
            $hasCustom = $hasCustom || $custom;
            $unit = max(0, $product->price
                + ($item['edition'] === $product->edition ? 0 : ($item['edition'] === 'Player Edition' ? $editionSurcharge : -$editionSurcharge))
                + ($custom ? $customizationFee : 0)
                + count($patches) * $patchFee);
            $line = $unit * $item['quantity'];
            $subtotal += $line;
            $lines[] = ['product' => $product, 'item' => $item, 'kit' => $kit, 'patches' => $patches, 'unit_price' => $unit, 'line_total' => $line];
        }

        [$coupon, $discount, $couponError] = $this->coupon($couponCode, $subtotal, $lock);

        $zone = $zoneName ? DeliveryZone::where('name', $zoneName)->where('is_active', true)->first() : null;
        $delivery = (int) ($zone->charge ?? 0);
        $advanceEnabled = StoreSetting::where('key', 'partial_advance_enabled')->value('value') !== '0';

        return [
            'lines' => $lines,
            'subtotal' => $subtotal,
            'coupon' => $coupon,
            'discount' => $discount,
            'coupon_error' => $couponError,
            'zone' => $zone,
            'delivery_charge' => $delivery,
            'total' => $subtotal - $discount + $delivery,
            'has_custom' => $hasCustom,
            'advance' => $hasCustom && $advanceEnabled ? $delivery : 0,
            'requires_advance' => $hasCustom && $advanceEnabled,
        ];
    }

    /** @return array{0: ?Coupon, 1: int, 2: ?string} */
    private function coupon(?string $code, int $subtotal, bool $lock): array
    {
        $code = strtoupper(trim((string) $code));
        if ($code === '') return [null, 0, null];

        $query = Coupon::whereRaw('UPPER(code) = ?', [$code]);
        $coupon = ($lock ? $query->lockForUpdate() : $query)->first();
        if (!$coupon || !$coupon->is_active) return [null, 0, 'This coupon code is not valid.'];
        if ($coupon->starts_at && $coupon->starts_at->isFuture()) return [null, 0, 'This coupon is not active yet.'];
        if ($coupon->expires_at && $coupon->expires_at->isPast()) return [null, 0, 'This coupon has expired.'];
        if ($coupon->usage_limit && $coupon->usage_count >= $coupon->usage_limit) return [null, 0, 'This coupon has been fully used.'];
        if ($subtotal < $coupon->min_order) return [null, 0, "Spend at least \${$coupon->min_order} to use this coupon."];

        $discount = $coupon->type === 'percent' ? intdiv($subtotal * min(100, (int) $coupon->value), 100) : (int) $coupon->value;
        return [$coupon, min($discount, $subtotal), null];
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
