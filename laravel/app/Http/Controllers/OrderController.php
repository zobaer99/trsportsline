<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Order;
use App\Services\OrderPricing;
use App\Services\PaymentMethods;
use App\Support\Phone;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    public function quote(Request $request, OrderPricing $pricing, PaymentMethods $payments): JsonResponse
    {
        $data = $request->validate(OrderPricing::ITEM_RULES + ['delivery_zone' => ['nullable','string','max:191'], 'coupon_code' => ['nullable','string','max:50'], 'country' => ['nullable','string','size:2','alpha']]);
        $quote = $pricing->quote($data['items'], $data['delivery_zone'] ?? null, $data['coupon_code'] ?? null);
        return response()->json(['data' => [
            'lines' => array_map(fn ($line) => ['unit_price' => $line['unit_price'], 'line_total' => $line['line_total']], $quote['lines']),
            'subtotal' => $quote['subtotal'], 'discount' => $quote['discount'], 'coupon_code' => $quote['coupon']?->code, 'coupon_error' => $quote['coupon_error'],
            'delivery_charge' => $quote['delivery_charge'], 'total' => $quote['total'], 'advance' => $quote['advance'], 'requires_advance' => $quote['requires_advance'],
            'payment_methods' => $payments->for(strtoupper($data['country'] ?? 'BD'), $quote['requires_advance']),
        ]]);
    }

    public function store(Request $request, OrderPricing $pricing, PaymentMethods $payments): JsonResponse
    {
        Phone::clean($request, 'customer.phone');
        $country = strtoupper((string) $request->input('customer.country', 'BD')) ?: 'BD';
        $data = $request->validate(OrderPricing::ITEM_RULES + [
            'customer.name' => ['required','string','max:120'], 'customer.phone' => ['required', Phone::RULE], 'customer.district' => ['required','string','max:80'], 'customer.address' => ['required','string','max:1000'],
            'customer.country' => ['nullable','string','size:2','alpha'], 'customer.email' => [$country === 'BD' ? 'nullable' : 'required','email','max:255'],
            'customer.state' => [$country === 'US' ? 'required' : 'nullable','string','max:80'], 'customer.postal_code' => [$country === 'US' ? 'required' : 'nullable','string','max:20'],
            'delivery_zone' => ['required','string','exists:delivery_zones,name'], 'payment_method' => ['required','string','max:40'], 'payment_reference' => ['nullable','string','max:80'],
            'coupon_code' => ['nullable','string','max:50'], 'notes' => ['nullable','string','max:500'],
        ]);
        return DB::transaction(function () use ($data, $pricing, $payments, $country): JsonResponse {
            $quote = $pricing->quote($data['items'], $data['delivery_zone'], $data['coupon_code'] ?? null, true);
            $zone = $quote['zone'];
            if (!$zone) throw ValidationException::withMessages(['delivery_zone' => 'Choose an available delivery zone.']);
            if ($quote['coupon_error']) throw ValidationException::withMessages(['coupon_code' => $quote['coupon_error']]);
            if (!$zone->serves($country)) throw ValidationException::withMessages(['delivery_zone' => 'That delivery zone does not ship to the selected country.']);
            $method = collect($payments->for($country, $quote['requires_advance']))->firstWhere('name', $data['payment_method']);
            if (!$method) throw ValidationException::withMessages(['payment_method' => $quote['requires_advance'] ? 'Custom print orders need an advance payment. Choose a prepaid method.' : 'That payment method is not available for your country.']);
            if ($method['needs_reference'] && empty($data['payment_reference'])) throw ValidationException::withMessages(['payment_reference' => 'Enter the transaction ID for your payment.']);
            $customer = Customer::firstOrNew(['phone' => $data['customer']['phone']]);
            $customer->name = $data['customer']['name'];
            $customer->district = $data['customer']['district'];
            $customer->address = $data['customer']['address'];
            $customer->country = $country;
            $customer->state = $data['customer']['state'] ?? null;
            $customer->postal_code = $data['customer']['postal_code'] ?? null;
            if (!empty($data['customer']['email']) && $customer->is_guest !== false) $customer->email = $data['customer']['email'];
            $guestAccessCode = null;
            if (!$customer->exists || $customer->is_guest) {
                $customer->is_guest = true;
                $guestAccessCode = strtoupper(Str::random(10));
                $customer->guest_access_token = Hash::make($guestAccessCode);
            }
            $customer->save();
            $order = Order::create(['customer_id' => $customer->id, 'order_number' => 'TR-'.now()->format('ymd').'-'.strtoupper(bin2hex(random_bytes(4))), 'customer_name' => $data['customer']['name'], 'phone' => $data['customer']['phone'], 'district' => $data['customer']['district'], 'address' => $data['customer']['address'], 'delivery_zone' => $zone->name, 'delivery_charge' => $zone->charge, 'payment_method' => $data['payment_method'], 'payment_reference' => $data['payment_reference'] ?? null, 'payment_status' => $method['needs_reference'] ? 'pending_review' : 'pending', 'email' => $data['customer']['email'] ?? null, 'country' => $country, 'state' => $data['customer']['state'] ?? null, 'postal_code' => $data['customer']['postal_code'] ?? null, 'advance_payment' => $quote['advance'], 'subtotal' => $quote['subtotal'], 'coupon_code' => $quote['coupon']?->code, 'discount' => $quote['discount'], 'total' => $quote['total'], 'notes' => $data['notes'] ?? null]);
            foreach ($quote['lines'] as $line) {
                ['product' => $product, 'item' => $item] = $line;
                $order->items()->create(['product_id' => $product->id, 'product_name' => $product->name, 'kit' => $line['kit'], 'size' => $item['size'], 'edition' => $item['edition'], 'custom_name' => $item['custom_name'] ?? null, 'custom_number' => $item['custom_number'] ?? null, 'patches' => $line['patches'], 'quantity' => $item['quantity'], 'unit_price' => $line['unit_price'], 'line_total' => $line['line_total']]);
                $product->decrement('stock', $item['quantity']);
            }
            $quote['coupon']?->increment('usage_count');
            return response()->json(['data' => $order->load('items'), 'order_number' => $order->order_number, 'guest_access_code' => $guestAccessCode], 201);
        });
    }

    public function track(Request $request): JsonResponse
    {
        Phone::clean($request);
        $data = $request->validate(['order_number' => ['required','string','max:40'], 'phone' => ['required', Phone::RULE]]);
        $order = Order::where('order_number', $data['order_number'])->where('phone', $data['phone'])->first();
        if (!$order) return response()->json(['message' => 'We could not find an order matching that ID and phone number.'], 404);
        return response()->json(['data' => ['order_number' => $order->order_number,'status' => $order->status,'status_label' => str($order->status)->replace('_', ' ')->title(),'courier' => $order->courier,'tracking_code' => $order->courier_tracking_code,'tracking_url' => $order->courier_tracking_url,'created_at' => $order->created_at]]);
    }
}
