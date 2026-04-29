/**
 * profile.js - Simple & Premium UX
 */
$(document).ready(function () {
    const token = localStorage.getItem('token');
    const user_id = localStorage.getItem('user_id');

    if (!token || !user_id) {
        window.location.href = 'login.html';
        return;
    }

    // 1. UX: Intelligent Auto-calculation from DOB
    $('#dob').on('change', function() {
        const dobValue = $(this).val();
        if (dobValue) {
            const birthDate = new Date(dobValue);
            const today = new Date();
            
            // Intelligence: Zodiac & Day
            const dayName = birthDate.toLocaleDateString('en-US', { weekday: 'long' });
            const zodiac = getZodiac(birthDate.getMonth() + 1, birthDate.getDate());
            
            $('#zodiacIcon').text(zodiac.icon);
            $('#birthdayText').text(`Born on a ${dayName}, ${zodiac.name}`);
            $('#dobInfo').removeClass('d-none');

            let age = today.getFullYear() - birthDate.getFullYear();
            const m = today.getMonth() - birthDate.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
            
            if (age >= 1 && age <= 100) {
                // Style: Smooth Counting Animation
                const $ageInput = $('#age');
                const startAge = parseInt($ageInput.val()) || 0;
                const targetAge = age;
                
                $({ countNum: startAge }).animate({ countNum: targetAge }, {
                    duration: 800,
                    easing: 'swing',
                    step: function() {
                        $ageInput.val(Math.ceil(this.countNum));
                    },
                    complete: function() {
                        $ageInput.val(targetAge).addClass('is-valid').removeClass('is-invalid');
                        $ageInput.parent().addClass('pulse-premium');
                        setTimeout(() => $ageInput.parent().removeClass('pulse-premium'), 1000);
                    }
                });
            } else {
                $('#age').val('').addClass('is-invalid');
            }
        }
    });

    function getZodiac(month, day) {
        const zodiacs = [
            { name: "Capricorn", icon: "♑", end: 19 }, { name: "Aquarius", icon: "♒", end: 18 },
            { name: "Pisces", icon: "♓", end: 20 }, { name: "Aries", icon: "♈", end: 19 },
            { name: "Taurus", icon: "♉", end: 20 }, { name: "Gemini", icon: "♊", end: 20 },
            { name: "Cancer", icon: "♋", end: 22 }, { name: "Leo", icon: "♌", end: 22 },
            { name: "Virgo", icon: "♍", end: 22 }, { name: "Libra", icon: "♎", end: 22 },
            { name: "Scorpio", icon: "♏", end: 21 }, { name: "Sagittarius", icon: "♐", end: 21 }
        ];
        const index = day > zodiacs[month - 1].end ? month % 12 : month - 1;
        return zodiacs[index];
    }

    // 2. UX: Premium Contact Formatting & Validation
    $('#contact').on('input', function() {
        let rawVal = $(this).val();
        let val = rawVal.replace(/\D/g, ''); // Remove non-digits
        
        let formatted = val;
        // Auto-formatting (+91 00000 00000)
        if (val.length > 0) {
            formatted = '+' + val.substring(0, 2);
            if (val.length > 2) formatted += ' ' + val.substring(2, 7);
            if (val.length > 7) formatted += ' ' + val.substring(7, 12);
        }
        
        // Always update the input to reflect the cleaned/formatted value
        $(this).val(formatted);

        // Verification Badge Logic
        if (val.length === 12) { // +91 (2) + Number (10)
            $(this).addClass('is-valid').removeClass('is-invalid');
            $('#contactCheck').removeClass('d-none');
        } else {
            $(this).removeClass('is-valid');
            $('#contactCheck').addClass('d-none');
        }
    });

    // 3. Form Submission
    $('#updateProfileBtn').click(function (e) {
        e.preventDefault();
        
        const age = $('#age').val();
        const dob = $('#dob').val();
        const contact = $('#contact').val().trim();

        if (!dob || !contact || !age) {
            showAlert('Please complete all premium fields.', 'danger');
            return;
        }

        const $btn = $(this);
        const originalText = $btn.html();
        $btn.html('<i class="fa-solid fa-spinner fa-spin me-2"></i>Syncing...').prop('disabled', true);

        $.ajax({
            url: 'php/profile.php',
            type: 'POST',
            data: { user_id: user_id, age: age, dob: dob, contact: contact },
            headers: { 'Authorization': token },
            success: function (res) {
                showAlert('<i class="fa-solid fa-check-circle me-2"></i>Profile updated successfully!', 'success');
            },
            error: function (xhr) {
                showAlert('Could not connect to server.', 'danger');
            },
            complete: function() {
                $btn.html(originalText).prop('disabled', false);
            }
        });
    });

    // 4. Initial Data Load
    function loadProfile() {
        $.ajax({
            url: 'php/profile.php',
            type: 'GET',
            data: { user_id: user_id },
            headers: { 'Authorization': token },
            success: function (res) {
                if (res.status === 'success' && res.data) {
                    $('#age').val(res.data.age);
                    $('#dob').val(res.data.dob).trigger('change');
                    $('#contact').val(res.data.contact).trigger('input');
                }
            }
        });
    }
    loadProfile();

    $('#logoutBtn').click(function () {
        localStorage.removeItem('token');
        localStorage.removeItem('user_id');
        window.location.href = 'login.html';
    });

    function showAlert(message, type) {
        $('#alertMessage').html(message).removeClass('d-none alert-success alert-danger').addClass('alert-' + type).hide().fadeIn();
        if (type === 'success') setTimeout(() => $('#alertMessage').fadeOut(), 5000);
    }
});
