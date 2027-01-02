from lifecycle import lifecycle,historic_rates
from expense_types import recommendations,field_layout,type_views,type_matrix,legacy_restore
from category_upgrade import category_upgrade
from product import precision,categories,billing,possessions,overview,portability,terms
from fx_browser import fx_ui,fx_cache,fx_tabs,fx_footer
from ui_matrix import brand,matrix,shell_matrix
from footer import footer
from settings_ui import weeks,versions
from calendar_ui import calendar,disabled_days
from choices import choices,touch
from browser import run,gallery
from audit import accessibility,performance,denied
from sample import sample,tabs,backup
from shell import shell
from storage import storage
from upgrade import upgrade
run([brand,matrix,shell_matrix,gallery,choices,touch,calendar,disabled_days,weeks,versions,storage,category_upgrade,precision,categories,billing,possessions,overview,portability,terms,shell,sample,backup,tabs,fx_ui,fx_cache,fx_tabs,fx_footer,accessibility,denied,upgrade,footer,performance,recommendations,field_layout,type_views,type_matrix,legacy_restore,lifecycle,historic_rates])
