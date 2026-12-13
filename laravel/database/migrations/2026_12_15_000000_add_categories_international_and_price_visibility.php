<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration {
    /** Old Bangladesh-only copy => international copy. Only untouched defaults are replaced. */
    private array $copy = [
        'product_page_delivery_note' => ['Delivery across Bangladesh in 2–4 days.', 'Worldwide shipping. Delivery time depends on your country.'],
        'footer_address' => ['Dhaka, Bangladesh · Delivery nationwide', 'Made in Bangladesh · Shipping to the USA and worldwide'],
        'footer_whatsapp' => ['8801700000000', ''],
    ];

    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80)->unique();
            $table->string('slug', 100)->unique();
            $table->string('description', 500)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        $names = collect(['Player Edition', 'Fan Edition', 'Custom Team Jerseys', 'Retro Classics', 'Sports Gear'])
            ->merge(DB::table('products')->distinct()->pluck('category'))
            ->map(fn ($name) => trim((string) $name))->filter()->unique(fn ($name) => Str::slug($name))->values();
        foreach ($names as $index => $name) {
            DB::table('categories')->insert(['name' => $name, 'slug' => Str::slug($name), 'sort_order' => $index * 10, 'created_at' => now(), 'updated_at' => now()]);
        }

        Schema::table('price_table_groups', function (Blueprint $table) {
            $table->boolean('show_moq')->default(true);
            $table->boolean('show_offer')->default(true);
        });
        Schema::table('price_table_entries', function (Blueprint $table) {
            $table->boolean('is_active')->default(true);
            $table->decimal('price', 10, 2)->change();
            $table->decimal('offer_price', 10, 2)->nullable()->change();
        });
        Schema::table('price_table_addons', function (Blueprint $table) {
            $table->boolean('is_active')->default(true);
            $table->decimal('amount', 10, 2)->default(0)->change();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('phone', 20)->change();
            $table->string('email')->nullable();
            $table->string('country', 2)->default('BD');
            $table->string('state', 80)->nullable();
            $table->string('postal_code', 20)->nullable();
        });
        Schema::table('customers', function (Blueprint $table) {
            $table->string('country', 2)->nullable();
            $table->string('state', 80)->nullable();
            $table->string('postal_code', 20)->nullable();
        });
        Schema::table('custom_order_inquiries', fn (Blueprint $table) => $table->string('phone', 20)->change());

        // Zones that already exist are Bangladesh zones. A zone without a country serves every other country.
        Schema::table('delivery_zones', fn (Blueprint $table) => $table->string('country', 2)->nullable());
        DB::table('delivery_zones')->update(['country' => 'BD']);
        // Added switched off: the store owner sets the real shipping charge before turning them on.
        if (DB::table('delivery_zones')->exists()) {
            foreach ([['United States', 'US'], ['International', null]] as [$name, $country]) {
                DB::table('delivery_zones')->insertOrIgnore(['name' => $name, 'country' => $country, 'charge' => 0, 'is_active' => false, 'created_at' => now(), 'updated_at' => now()]);
            }
        }

        foreach (['show_price_table' => '1', 'cod_enabled' => '1', 'paypal_email' => '', 'zelle_contact' => '', 'bank_transfer_details' => '', 'footer_us_phone' => ''] as $key => $value) {
            DB::table('store_settings')->insertOrIgnore(['key' => $key, 'value' => $value, 'is_secret' => false, 'created_at' => now(), 'updated_at' => now()]);
        }

        foreach ($this->copy as $key => [$old, $new]) {
            DB::table('store_settings')->where('key', $key)->where('value', $old)->update(['value' => $new]);
        }
        DB::table('store_sections')->where('section_key', 'features')->where('body', 'Nationwide delivery|Quality checked kits|bKash · Nagad · COD|Real human support')
            ->update(['body' => 'Worldwide shipping|Quality checked kits|Secure payment options|Real human support']);
    }

    public function down(): void
    {
        Schema::dropIfExists('categories');
        Schema::table('price_table_groups', fn (Blueprint $table) => $table->dropColumn(['show_moq', 'show_offer']));
        Schema::table('price_table_entries', fn (Blueprint $table) => $table->dropColumn('is_active'));
        Schema::table('price_table_addons', fn (Blueprint $table) => $table->dropColumn('is_active'));
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['email', 'country', 'state', 'postal_code']));
        Schema::table('customers', fn (Blueprint $table) => $table->dropColumn(['country', 'state', 'postal_code']));
        Schema::table('delivery_zones', fn (Blueprint $table) => $table->dropColumn('country'));
    }
};
