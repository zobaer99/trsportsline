<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutPricingTest extends TestCase
{
    use RefreshDatabase;

    private function item(array $extra = []): array
    {
        return $extra + ['product_slug' => 'legacy-cross-kit', 'size' => 'M', 'edition' => 'Fan Edition', 'quantity' => 2];
    }

    private function order(array $extra = []): array
    {
        return $extra + [
            'customer' => ['name' => 'Test buyer', 'phone' => '01712345678', 'district' => 'Dhaka', 'address' => '12 Example Road'],
            'delivery_zone' => 'Inside Dhaka', 'payment_method' => 'Cash on Delivery', 'items' => [$this->item()],
        ];
    }

    public function test_quote_applies_a_percent_coupon_and_delivery(): void
    {
        $this->seed();
        Coupon::create(['code' => 'MATCH10', 'type' => 'percent', 'value' => 10, 'is_active' => true]);

        $this->postJson('/api/orders/quote', ['items' => [$this->item()], 'delivery_zone' => 'Inside Dhaka', 'coupon_code' => 'match10'])
            ->assertOk()
            ->assertJsonPath('data.subtotal', 48)->assertJsonPath('data.discount', 4)->assertJsonPath('data.total', 47);
    }

    public function test_quote_explains_a_bad_coupon_without_failing(): void
    {
        $this->seed();

        $this->postJson('/api/orders/quote', ['items' => [$this->item()], 'coupon_code' => 'NOPE'])
            ->assertOk()->assertJsonPath('data.discount', 0)->assertJsonPath('data.coupon_error', 'This coupon code is not valid.');
    }

    public function test_order_saves_discount_note_and_counts_the_coupon_use(): void
    {
        $this->seed();
        $coupon = Coupon::create(['code' => 'FLAT5', 'type' => 'fixed', 'value' => 5, 'usage_limit' => 1, 'is_active' => true]);

        $this->postJson('/api/orders', $this->order(['coupon_code' => 'FLAT5', 'notes' => 'Call after 5pm']))
            ->assertCreated()->assertJsonPath('data.discount', 5)->assertJsonPath('data.total', 46)->assertJsonPath('data.items.0.kit', 'home');
        $this->assertSame(1, $coupon->fresh()->usage_count);
        $this->assertDatabaseHas('orders', ['notes' => 'Call after 5pm', 'coupon_code' => 'FLAT5']);

        $this->postJson('/api/orders', $this->order(['coupon_code' => 'FLAT5']))->assertUnprocessable()->assertJsonValidationErrors(['coupon_code']);
    }

    public function test_stock_is_checked_across_all_lines_of_one_product(): void
    {
        $this->seed();
        Product::where('slug', 'legacy-cross-kit')->update(['stock' => 3]);

        $this->postJson('/api/orders', $this->order(['items' => [$this->item(), $this->item(['size' => 'L'])]]))
            ->assertUnprocessable()->assertJsonValidationErrors(['items']);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_away_kit_can_only_be_ordered_when_the_product_has_one(): void
    {
        $this->seed();
        $order = $this->order(['items' => [$this->item(['kit' => 'away'])]]);
        $this->postJson('/api/orders', $order)->assertUnprocessable()->assertJsonValidationErrors(['items']);

        Product::where('slug', 'legacy-cross-kit')->first()->update(['kits' => [['key' => 'away', 'image_url' => '/away.webp']]]);
        $this->postJson('/api/orders', $order)->assertCreated()->assertJsonPath('data.items.0.kit', 'away');
    }

    public function test_admin_can_save_gallery_images_and_optional_kits(): void
    {
        $admin = User::create(['name' => 'Store admin', 'email' => 'admin@example.com', 'password' => 'a-strong-password']);
        $token = $admin->createToken('admin-dashboard', ['admin'])->plainTextToken;

        $this->withToken($token)->postJson('/api/admin/products', [
            'slug' => 'club-kit', 'name' => 'Club Kit', 'category' => 'Fan Edition', 'price' => 30,
            'image_url' => '/front.webp', 'back_image_url' => '/back.webp', 'gallery_images' => ['/detail.webp'], 'kit_color' => '#112233',
            'kits' => [['key' => 'away', 'image_url' => '/away.webp', 'back_image_url' => null, 'color' => '#ffffff', 'accent' => '#000000']],
        ])->assertCreated();

        $this->getJson('/api/products/club-kit')->assertOk()
            ->assertJsonPath('data.kits.0.key', 'away')->assertJsonPath('data.gallery_images.0', '/detail.webp')->assertJsonPath('data.kit_color', '#112233');
    }
}
