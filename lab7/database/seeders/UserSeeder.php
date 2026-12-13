<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            ['editor@example.test', 'Editor', 'editor', env('EDITOR_PASSWORD')],
            ['viewer@example.test', 'Viewer', 'viewer', env('VIEWER_PASSWORD')],
        ];

        foreach ($accounts as [$email, $name, $role, $password]) {
            if (! $password) {
                $this->command->warn("Пропущено {$email}: пароль не задано в .env");
                continue;
            }

            $user = User::firstOrNew(['email' => $email]);
            $user->name = $name;
            $user->password = Hash::make($password);
            $user->role = $role;
            $user->save();
        }
    }
}