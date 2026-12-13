<?php

namespace Tests\Feature;

use App\Models\GalleryItem;
use App\Models\User;
use Database\Seeders\GallerySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GalleryTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_fills_an_empty_gallery_once_and_keeps_admin_changes(): void
    {
        $this->seed(GallerySeeder::class);
        $count = GalleryItem::count();
        GalleryItem::first()->delete();
        $this->seed(GallerySeeder::class);

        $this->assertSame(15, $count);
        $this->assertSame(14, GalleryItem::count());
    }

    public function test_admin_can_add_hide_and_delete_gallery_photos(): void
    {
        $admin = User::create(['name' => 'Store admin', 'email' => 'admin@example.com', 'password' => 'a-strong-password']);
        $token = $admin->createToken('admin-dashboard', ['admin'])->plainTextToken;

        $id = $this->withToken($token)->postJson('/api/admin/gallery', ['type' => 'jersey', 'title' => 'New kit', 'front_image' => '/front.webp'])
            ->assertCreated()->json('data.id');
        $this->getJson('/api/gallery')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'New kit');

        $this->withToken($token)->patchJson("/api/admin/gallery/{$id}", ['is_active' => false])->assertOk();
        $this->getJson('/api/gallery')->assertJsonCount(0, 'data');

        $this->withToken($token)->deleteJson("/api/admin/gallery/{$id}")->assertOk();
        $this->assertDatabaseCount('gallery_items', 0);
    }

    public function test_gallery_admin_routes_require_sign_in(): void
    {
        $this->postJson('/api/admin/gallery', [])->assertUnauthorized();
    }
}
