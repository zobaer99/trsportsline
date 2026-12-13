<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\DeliveryZone;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InternationalAndAdminTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): static
    {
        $admin = User::create(['name' => 'Store admin', 'email' => 'admin@example.com', 'password' => 'a-strong-password']);
        return $this->withToken($admin->createToken('admin-dashboard', ['admin'])->plainTextToken);
    }

    private function usOrder(array $customer = [], array $extra = []): array
    {
        return $extra + [
            'customer' => $customer + ['name' => 'US buyer', 'phone' => '+1 (212) 555-0182', 'email' => 'buyer@example.com', 'country' => 'US', 'state' => 'NY', 'postal_code' => '10001', 'district' => 'New York', 'address' => '12 Example Ave'],
            'delivery_zone' => 'United States', 'payment_method' => 'Pay by invoice',
            'items' => [['product_slug' => 'legacy-cross-kit', 'size' => 'M', 'edition' => 'Fan Edition', 'quantity' => 1]],
        ];
    }

    private function openUsShipping(): void
    {
        $this->seed();
        DeliveryZone::updateOrCreate(['name' => 'United States'], ['country' => 'US', 'charge' => 15, 'is_active' => true]);
    }

    public function test_us_buyer_can_order_with_a_us_number_and_track_it(): void
    {
        $this->openUsShipping();

        $response = $this->postJson('/api/orders', $this->usOrder())->assertCreated()
            ->assertJsonPath('data.phone', '+12125550182')->assertJsonPath('data.country', 'US')->assertJsonPath('data.delivery_charge', 15);

        $this->postJson('/api/orders/track', ['order_number' => $response->json('order_number'), 'phone' => '+1 212-555-0182'])->assertOk();
        $this->postJson('/api/account/guest-login', ['phone' => '+12125550182', 'access_code' => $response->json('guest_access_code')])->assertOk();
    }

    public function test_us_orders_need_a_zip_email_and_a_method_and_zone_that_fit_the_country(): void
    {
        $this->openUsShipping();

        $this->postJson('/api/orders', $this->usOrder(['postal_code' => null, 'email' => null, 'phone' => '+1 123']))
            ->assertUnprocessable()->assertJsonValidationErrors(['customer.postal_code', 'customer.email', 'customer.phone']);
        $this->postJson('/api/orders', $this->usOrder([], ['payment_method' => 'Cash on Delivery']))->assertUnprocessable()->assertJsonValidationErrors(['payment_method']);
        $this->postJson('/api/orders', $this->usOrder([], ['delivery_zone' => 'Inside Dhaka']))->assertUnprocessable()->assertJsonValidationErrors(['delivery_zone']);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_quote_lists_payment_methods_for_the_country(): void
    {
        $this->seed();
        StoreSetting::where('key', 'zelle_contact')->update(['value' => '+1 212 555 0100']);
        $items = [['product_slug' => 'legacy-cross-kit', 'size' => 'M', 'edition' => 'Fan Edition', 'quantity' => 1]];
        $names = fn (string $country) => array_column($this->postJson('/api/orders/quote', ['items' => $items, 'country' => $country])->assertOk()->json('data.payment_methods'), 'name');

        $this->assertSame(['Cash on Delivery', 'bKash', 'Nagad'], $names('BD'));
        $this->assertSame(['Zelle', 'Pay by invoice'], $names('US'));
        $this->assertSame(['Pay by invoice'], $names('GB'));
    }

    public function test_hidden_category_disappears_with_its_products_and_rename_follows(): void
    {
        $this->seed();
        $retro = Category::where('slug', 'retro-classics')->firstOrFail();
        $this->admin()->putJson("/api/admin/categories/{$retro->id}", ['name' => 'Retro', 'is_active' => false])->assertOk();

        $this->assertNotContains('retro-classics', array_column($this->getJson('/api/categories')->json('data'), 'slug'));
        $this->assertSame('Retro', Product::where('slug', 'legacy-cross-kit')->value('category'));
        $this->getJson('/api/products/legacy-cross-kit')->assertNotFound();
        $this->admin_delete("/api/admin/categories/{$retro->id}");
        $this->getJson('/api/products/legacy-cross-kit')->assertOk();
    }

    private function admin_delete(string $url): void
    {
        $token = User::first()->createToken('admin-dashboard', ['admin'])->plainTextToken;
        $this->withToken($token)->deleteJson($url)->assertOk();
    }

    public function test_admin_can_delete_a_product_and_an_unused_image(): void
    {
        $this->seed();
        Storage::fake('public');
        $admin = $this->admin();
        $name = $admin->postJson('/api/admin/media', ['file' => UploadedFile::fake()->image('kit.jpg')])->assertCreated()->json('data.name');
        $product = Product::where('slug', 'legacy-cross-kit')->first();
        $product->update(['image_url' => '/storage/storefront/'.$name]);

        $admin->deleteJson('/api/admin/media/'.$name)->assertUnprocessable();
        $admin->deleteJson('/api/admin/products/'.$product->id)->assertOk();
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
        $admin->deleteJson('/api/admin/media/'.$name)->assertOk();
        Storage::disk('public')->assertMissing('storefront/'.$name);
    }

    public function test_price_rows_and_the_whole_table_can_be_hidden(): void
    {
        $this->seed();
        $admin = $this->admin();
        $groups = $admin->getJson('/api/admin/pricing')->json('data');
        $groups[0]['entries'][0]['is_active'] = false;
        $groups[0]['entries'][1]['price'] = 2.75;
        $admin->putJson('/api/admin/pricing', ['groups' => $groups])->assertOk();

        $public = $this->getJson('/api/pricing')->assertOk()->json('data.0.entries');
        $this->assertCount(count($groups[0]['entries']) - 1, $public);
        $this->assertSame(2.75, $public[0]['price']);

        $admin->putJson('/api/admin/settings', ['settings' => ['show_price_table' => '0']])->assertOk();
        $this->getJson('/api/pricing')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_token_header_fallback_reaches_admin_routes(): void
    {
        $admin = User::create(['name' => 'Store admin', 'email' => 'admin@example.com', 'password' => 'a-strong-password']);
        $token = $admin->createToken('admin-dashboard', ['admin'])->plainTextToken;

        $this->getJson('/api/admin/products', ['X-Auth-Token' => $token])->assertOk();
    }
}
