/**
 * login.js - Hybrid Cloud Authentication (Strict JQuery AJAX)
 */
$(document).ready(function() {
    $('#loginForm').on('submit', function(e) {
        e.preventDefault();

        // 1. Reset UI
        const alertBox = $('#alertMessage');
        alertBox.addClass('d-none').removeClass('alert-success alert-danger');
        
        const $btn = $('#loginBtn');
        const originalText = $btn.html();
        $btn.html('<i class="fa-solid fa-spinner fa-spin me-2"></i>Verifying...').prop('disabled', true);

        // 2. Collect Data
        const email = $('#email').val().trim();
        const password = $('#password').val();

        // 3. Send Request (Strictly JQuery AJAX)
        $.ajax({
            url: 'php/login.php',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ email, password }),
            dataType: 'json',
            success: function(data) {
                if (data.success) {
                    // 4. LocalStorage Session (Strict Requirement)
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user_id', data.user_id);
                    localStorage.setItem('user_name', data.name);
                    
                    showAlert('Success! Redirecting to profile...', 'success');
                    
                    setTimeout(() => {
                        window.location.href = 'profile.html';
                    }, 1000);
                } else {
                    showAlert(data.message || 'Login failed.', 'danger');
                }
            },
            error: function(xhr) {
                const res = xhr.responseJSON;
                showAlert(res?.message || 'Invalid credentials or server error.', 'danger');
            },
            complete: function() {
                $btn.html(originalText).prop('disabled', false);
            }
        });
    });

    function showAlert(message, type) {
        $('#alertMessage').html(message).removeClass('d-none alert-success alert-danger').addClass('alert-' + type).hide().fadeIn();
    }

    // Password Toggle
    $('#togglePassword').on('click', function() {
        const input = $('#password');
        const icon = $('#eyeIcon');
        const type = input.attr('type') === 'password' ? 'text' : 'password';
        input.attr('type', type);
        icon.toggleClass('fa-eye fa-eye-slash');
    });
});

