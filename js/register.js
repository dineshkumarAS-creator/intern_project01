/**
 * register.js - Hybrid Cloud Registration (Strict JQuery AJAX)
 */
$(document).ready(function() {
    $('#registerForm').on('submit', function(e) {
        e.preventDefault();

        // 1. Reset UI
        const alertBox = $('#alertMessage');
        alertBox.addClass('d-none').removeClass('alert-success alert-danger');
        
        const $btn = $('#registerBtn');
        const originalText = $btn.html();
        $btn.html('<i class="fa-solid fa-spinner fa-spin me-2"></i>Creating Account...').prop('disabled', true);

        // 2. Collect Data
        const data = {
            name: $('#name').val().trim(),
            email: $('#email').val().trim(),
            password: $('#password').val(),
            dob: $('#dob').val(),
            phone: $('#phone').val()
        };

        // 3. Send Request (Strictly using JQuery AJAX)
        $.ajax({
            url: 'php/register.php',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(data),
            dataType: 'json',
            success: function(result) {
                if (result.success) {
                    showAlert('Account created! Redirecting to login...', 'success');
                    setTimeout(() => {
                        window.location.href = 'login.html';
                    }, 1500);
                } else {
                    showAlert(result.message || 'Registration failed.', 'danger');
                }
            },
            error: function(xhr) {
                const res = xhr.responseJSON;
                showAlert(res?.message || 'Server connection error.', 'danger');
            },
            complete: function() {
                $btn.html(originalText).prop('disabled', false);
            }
        });
    });

    function showAlert(message, type) {
        $('#alertMessage').html(message).removeClass('d-none alert-success alert-danger').addClass('alert-' + type).hide().fadeIn();
    }
});

