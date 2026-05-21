// public/js/main.js

document.addEventListener('DOMContentLoaded', () => {

    // ── Preview ảnh khi chọn file ──
    const imgInput   = document.getElementById('img_input');
    const imgPreview = document.getElementById('img_preview');
    const uploadText = document.getElementById('upload_text');

    if (imgInput && imgPreview) {
        imgInput.addEventListener('change', function () {
            const file = this.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                imgPreview.src = e.target.result;
                imgPreview.classList.add('show');
                if (uploadText) uploadText.style.display = 'none';
            };
            reader.readAsDataURL(file);
        });
    }

    // ── Auto-dismiss alerts sau 4 giây ──
    document.querySelectorAll('.alert').forEach(el => {
        setTimeout(() => {
            el.style.transition = 'opacity .4s';
            el.style.opacity = '0';
            setTimeout(() => el.remove(), 400);
        }, 4000);
    });

    // ── AJAX Xóa sản phẩm / danh mục ──
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            const name = btn.dataset.name || 'mục này';
            if (!confirm(`Xóa "${name}"?`)) return;

            const url = btn.getAttribute('href');
            try {
                const res  = await fetch(url, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' }
                });
                const data = await res.json();

                if (data.success) {
                    showAlert('✅ ' + data.message, 'success');
                    const row = btn.closest('tr');
                    if (row) {
                        row.style.transition = 'opacity .3s';
                        row.style.opacity = '0';
                        setTimeout(() => { row.remove(); }, 300);
                    }
                } else {
                    showAlert('❌ ' + data.message, 'error');
                }
            } catch (err) {
                showAlert('❌ Có lỗi xảy ra.', 'error');
            }
        });
    });

    // ── Hiện alert động ──
    function showAlert(message, type = 'success') {
        const div = document.createElement('div');
        div.className = `alert alert-${type}`;
        div.textContent = message;
        const pageBody = document.querySelector('.page-body');
        if (pageBody) {
            pageBody.insertBefore(div, pageBody.firstChild);
            setTimeout(() => {
                div.style.transition = 'opacity .4s';
                div.style.opacity = '0';
                setTimeout(() => div.remove(), 400);
            }, 4000);
        }
    }
});
